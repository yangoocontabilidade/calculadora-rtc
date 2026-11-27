import { Decimal, dividirPorCem } from '../numerico/index.js';
import { criarErro } from '../erros/index.js';

export const TIPOS_DE_ALIQUOTA = Object.freeze({
  PADRAO: 'Padrão',
  REFERENCIA: 'Uniforme nacional (referência)',
  UNIFORME_SETORIAL: 'Uniforme setorial',
  FIXA: 'Fixa',
  SEM_ALIQUOTA: 'Sem alíquota',
  COMBINADAS: 'Alíquotas Combinadas (Ad Valorem e Ad Rem)',
});

const CODIGO_COM_TIPO_FORCADO = '510001';

/**
 * Valores fixos da monofasia de combustíveis. Sem busca da alíquota ad rem,
 * o ramo setorial com monofasia usa estas constantes.
 */
export const CONSTANTES_DA_MONOFASIA = Object.freeze({
  percentualBiocombustivel: Decimal.de('30'),
  percentualDiferimento: Decimal.de('100'),
  variacaoPontoPercentual: Decimal.de('5'),
  aliquotaAdRemSecundaria: Decimal.de('0.1922'),
  aliquotaAdRemPrincipal: Decimal.de('0.7925'),
});

const SEM_MONOFASIA = Object.freeze({
  aliquotaAdRemPrincipal: null,
  aliquotaAdRemSecundaria: null,
  variacaoPontoPercentual: null,
  percentualBiocombustivel: null,
  percentualDiferimento: null,
});

/**
 * Tipo de alíquota da classificação. O tipo da classificação 510001 está ausente da tabela de
 * origem e é fixado em "Padrão".
 * @param {{ codigo: string, tipoAliquota: string | null }} classificacao
 * @returns {string | null}
 */
export function obterTipoDeAliquota(classificacao) {
  return classificacao.codigo === CODIGO_COM_TIPO_FORCADO ? TIPOS_DE_ALIQUOTA.PADRAO : classificacao.tipoAliquota;
}

/**
 * @typedef {object} AliquotaSelecionada
 * @property {Decimal | null} valorAliquota fração da alíquota, ou nulo se o tipo não define uma
 * @property {boolean} aliquotaInformadaAplicada a alíquota nominal do item foi a escolhida
 * @property {boolean} aliquotaDivididaPorCem o valor está em fração e a saída o reapresenta em percentagem
 * @property {typeof SEM_MONOFASIA} monofasia variáveis da monofasia, nulas fora do ramo setorial com monofasia
 */

function informada(aliquotaInformada) {
  return { valorAliquota: dividirPorCem(aliquotaInformada), aliquotaInformadaAplicada: true, aliquotaDivididaPorCem: true };
}

function buscada(valorAliquota) {
  return { valorAliquota, aliquotaInformadaAplicada: false, aliquotaDivididaPorCem: true };
}

function aliquotaPadrao({ dados, tributo, codigoUf, codigoMunicipio, data }) {
  return dividirPorCem(dados.buscarAliquotaPadrao(tributo.codigo, codigoUf, codigoMunicipio, data).valorAplicavel);
}

function aliquotaUniformeSetorial({ dados, tributo, item, classificacao, data }) {
  const deServico = dados.buscarValorAdValoremServico(item.nbs ?? null, tributo.codigo, classificacao.id, data);
  const valor = deServico ?? dados.buscarAliquotaAdValoremPorClassificacao(tributo.codigo, classificacao.id, data);
  if (valor === null) {
    throw criarErro('ErroGenericoValidacaoException', { mensagem: `Alíquota uniforme setorial não encontrada em ${data}` });
  }
  return dividirPorCem(valor);
}

function aliquotaFixa({ dados, tributo, classificacao, data }) {
  const valor = dados.buscarAliquotaAdValoremPorClassificacao(tributo.codigo, classificacao.id, data);
  if (valor === null) {
    throw criarErro('ErroGenericoValidacaoException', { mensagem: `Alíquota fixa não encontrada em ${data}` });
  }
  return dividirPorCem(valor);
}

function monofasiaSetorial() {
  const constantes = CONSTANTES_DA_MONOFASIA;
  return {
    valorAliquota: null,
    aliquotaInformadaAplicada: false,
    aliquotaDivididaPorCem: false,
    monofasia: {
      aliquotaAdRemPrincipal: constantes.aliquotaAdRemPrincipal,
      aliquotaAdRemSecundaria: constantes.aliquotaAdRemSecundaria,
      variacaoPontoPercentual: constantes.variacaoPontoPercentual,
      percentualBiocombustivel: dividirPorCem(constantes.percentualBiocombustivel),
      percentualDiferimento: dividirPorCem(constantes.percentualDiferimento),
    },
  };
}

/**
 * Seleciona o valor da alíquota conforme o tipo da classificação. A alíquota nominal informada
 * prevalece sobre a busca, exceto no ramo setorial com monofasia, que a ignora.
 *
 * @param {object} entrada
 * @param {string | null} entrada.tipoAliquota
 * @param {import('./tributos.js').Tributo} entrada.tributo
 * @param {{ id: number }} entrada.classificacao
 * @param {{ inPossuiMonofasia: boolean }} entrada.tratamento
 * @param {Decimal | null} entrada.aliquotaInformada alíquota nominal em percentagem
 * @param {import('./modelo-do-item.js').ItemNormalizado} entrada.item
 * @param {number | null} entrada.codigoUf
 * @param {number | null} entrada.codigoMunicipio
 * @param {string} entrada.data
 * @param {string | null} entrada.cst CST da tributação regular, usado só na mensagem de erro
 * @param {string | null} entrada.cClassTrib cClassTrib da tributação regular, usado só na mensagem de erro
 * @param {ReturnType<typeof import('../dados/index.js').criarRepositorio>} entrada.dados
 * @returns {AliquotaSelecionada}
 */
export function selecionarAliquota(entrada) {
  const { tipoAliquota, tratamento, aliquotaInformada } = entrada;
  const temInformada = aliquotaInformada !== null && aliquotaInformada !== undefined;
  const resolver = (buscar) => (temInformada ? informada(aliquotaInformada) : buscada(buscar(entrada)));
  const completar = (selecao) => ({ monofasia: SEM_MONOFASIA, ...selecao });

  // O original desreferencia o tipo ao escolher o ramo; tipo nulo é falha técnica, não tipo desconhecido.
  if (tipoAliquota === null || tipoAliquota === undefined) {
    throw new TypeError('Tipo de alíquota ausente na classificação');
  }

  switch (tipoAliquota) {
    case TIPOS_DE_ALIQUOTA.PADRAO:
      return completar(resolver(aliquotaPadrao));
    case TIPOS_DE_ALIQUOTA.REFERENCIA:
      return completar(resolver((e) => dividirPorCem(e.dados.buscarAliquotaReferencia(e.tributo.codigo, e.data))));
    case TIPOS_DE_ALIQUOTA.UNIFORME_SETORIAL:
      return tratamento.inPossuiMonofasia ? monofasiaSetorial() : completar(resolver(aliquotaUniformeSetorial));
    case TIPOS_DE_ALIQUOTA.FIXA:
      return completar(resolver(aliquotaFixa));
    case TIPOS_DE_ALIQUOTA.SEM_ALIQUOTA:
      return completar(
        temInformada
          ? informada(aliquotaInformada)
          : { valorAliquota: Decimal.ZERO, aliquotaInformadaAplicada: false, aliquotaDivididaPorCem: false },
      );
    case TIPOS_DE_ALIQUOTA.COMBINADAS:
      return completar({ valorAliquota: null, aliquotaInformadaAplicada: false, aliquotaDivididaPorCem: false });
    default:
      throw criarErro('TipoAliquotaDesconhecidoException', {
        tipoAliquota,
        cClassTrib: entrada.cClassTrib,
        cst: entrada.cst,
      });
  }
}
