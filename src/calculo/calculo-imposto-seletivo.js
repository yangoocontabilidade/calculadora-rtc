import { Decimal, dividirPorCem } from '../numerico/index.js';
import { ESTAGIOS_IMPOSTO_SELETIVO, avaliarNoEstagio, expressaoPreenchida } from './vocabulario-e-estagios.js';
import { valorImpostoSeletivoInformado } from './modelo-do-item.js';

/**
 * Alíquotas do Imposto Seletivo aplicáveis ao item. A ad valorem está em percentagem e a ad rem
 * é o valor por unidade de medida.
 *
 * @typedef {object} AliquotaImpostoSeletivo
 * @property {Decimal | null} aliquotaAdValorem
 * @property {Decimal | null} aliquotaAdRem
 * @property {string | null} [unidadeMedida]
 */

/**
 * @typedef {object} ContextoImpostoSeletivo
 * @property {import('./modelo-do-item.js').ItemNormalizado & { impostoSeletivo: import('./modelo-do-item.js').ImpostoSeletivoDoItem }} item
 * @property {{ tratamentoId: number, classificacaoId: number }} tratamentoClassificacao
 * @property {AliquotaImpostoSeletivo} aliquotaImpostoSeletivo
 * @property {ReturnType<typeof import('../dados/index.js').criarRepositorio>} dados
 */

/**
 * Saída do Imposto Seletivo, com os nomes e as escalas do original e sem formatação.
 *
 * @typedef {object} SaidaImpostoSeletivo
 * @property {string} CSTIS
 * @property {string} cClassTribIS
 * @property {Decimal} vBCIS
 * @property {Decimal | null} pIS alíquota ad valorem em percentagem
 * @property {Decimal | null} pISEspec alíquota ad rem, mantida por compatibilidade
 * @property {Decimal | null} adRemIS alíquota ad rem
 * @property {string | null} uTrib
 * @property {Decimal | null} qTrib
 * @property {Decimal | null} vIS nulo se o tratamento não tem expressão de tributo devido
 * @property {string | null} memoriaCalculo preenchida pela etapa de memória de cálculo
 */

function montarValores(item, aliquotaImpostoSeletivo) {
  const imposto = item.impostoSeletivo;
  return {
    quantidade: imposto.quantidade,
    baseCalculoInformada: imposto.baseCalculo,
    impostoSeletivoInformado: valorImpostoSeletivoInformado(imposto),
    impostoSeletivoCalculado: Decimal.ZERO,
    aliquotaAdValorem: dividirPorCem(aliquotaImpostoSeletivo.aliquotaAdValorem ?? null),
    aliquotaAdRem: aliquotaImpostoSeletivo.aliquotaAdRem ?? null,
  };
}

/**
 * Valor do Imposto Seletivo que entra na base de CBS e IBS; zero se o tributo devido não foi calculado.
 * @param {SaidaImpostoSeletivo | null} saida
 * @returns {Decimal}
 */
export function valorImpostoSeletivo(saida) {
  return saida?.vIS ?? Decimal.ZERO;
}

/**
 * Calcula o Imposto Seletivo de um item. A alíquota e a alíquota efetiva não são avaliadas, então
 * as variáveis `aliquota` e `aliquotaEfetiva` valem zero nas expressões. A base e o tributo
 * calculado não têm guarda de expressão vazia.
 *
 * @param {ContextoImpostoSeletivo} contexto
 * @returns {{ saida: SaidaImpostoSeletivo, dadosDaMemoria: object }}
 */
export function calcularImpostoSeletivo(contexto) {
  const { item, aliquotaImpostoSeletivo, dados } = contexto;
  const tratamento = dados.buscarTratamentoTributario(contexto.tratamentoClassificacao.tratamentoId);
  const valores = montarValores(item, aliquotaImpostoSeletivo);

  const baseCalculo = avaliarNoEstagio(tratamento.expressaoBaseCalculo, ESTAGIOS_IMPOSTO_SELETIVO.baseCalculo, valores);
  valores.baseCalculo = baseCalculo;
  const tributoCalculado = avaliarNoEstagio(tratamento.expressaoTributoCalculado, ESTAGIOS_IMPOSTO_SELETIVO.tributoCalculado, valores);
  valores.tributoCalculado = tributoCalculado;
  const tributoDevido = expressaoPreenchida(tratamento.expressaoTributoDevido)
    ? avaliarNoEstagio(tratamento.expressaoTributoDevido, ESTAGIOS_IMPOSTO_SELETIVO.tributoDevido, valores)
    : null;

  const { aliquotaAdValorem, aliquotaAdRem } = valores;
  const imposto = item.impostoSeletivo;
  return {
    saida: {
      CSTIS: imposto.cst,
      cClassTribIS: imposto.cClassTrib,
      vBCIS: baseCalculo,
      pIS: aliquotaAdValorem === null ? null : aliquotaAdValorem.deslocarVirgulaDireita(2),
      pISEspec: aliquotaAdRem,
      adRemIS: aliquotaAdRem,
      uTrib: imposto.unidade ?? null,
      qTrib: imposto.quantidade,
      vIS: tributoDevido,
      memoriaCalculo: null,
    },
    dadosDaMemoria: {
      tratamentoTributario: tratamento,
      quantidade: imposto.quantidade,
      unidade: imposto.unidade ?? null,
      resultados: { baseCalculo, tributoCalculado, tributoDevido },
    },
  };
}
