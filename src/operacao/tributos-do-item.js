import { TRIBUTOS, calcularCbsIbs, calcularImpostoSeletivo, valorImpostoSeletivo } from '../calculo/index.js';
import { montarIbsCbs } from './grupo-ibs-cbs.js';
import { montarMemoriaDaOperacao } from './memoria.js';

/** O cálculo do IBS vem habilitado no perfil de execução local do original. */
export const IBS_HABILITADO_POR_PADRAO = true;

/**
 * Função opcional que monta a memória de cálculo de um tributo. Recebe os dados do tributo e
 * devolve o texto, ou nulo para deixar o campo sem memória.
 *
 * @callback MontarMemoria
 * @param {object} pedido
 * @param {'IMPOSTO_SELETIVO' | 'CBS_IBS'} pedido.tipo
 * @param {import('../calculo/tributos.js').Tributo} pedido.tributo
 * @param {{ tratamentoId: number, classificacaoId: number }} pedido.tratamentoClassificacao vínculo
 *   cuja classificação fundamenta a memória (na suspensão, o da suspensão)
 * @param {object} pedido.saida saída do tributo, antes do rateio da compra governamental
 * @param {object} pedido.dadosDaMemoria dados brutos do cálculo
 * @param {import('../numerico/index.js').Decimal | null} pedido.quantidade
 * @param {string | null} pedido.unidade
 * @param {string} pedido.data
 * @param {object} pedido.dados repositório de consultas
 * @returns {string | null | undefined}
 */

const preenchido = (texto) => typeof texto === 'string' && texto.trim() !== '';

/** Sem opção informada, a memória é montada, como no perfil local do original; `null` a desliga. */
function registrarMemoria(montarMemoria, pedido) {
  const montar = montarMemoria === undefined ? montarMemoriaDaOperacao : montarMemoria;
  if (typeof montar !== 'function') return;
  const memoria = montar(pedido);
  if (memoria !== null && memoria !== undefined) pedido.saida.memoriaCalculo = memoria;
}

function calcularImpostoSeletivoDoItem(preparado, opcoes) {
  const { item, data, tratamentoClassificacao } = preparado;
  const vinculo = tratamentoClassificacao.tratamentoClassificacaoImpostoSeletivo;
  if (vinculo === null) return null;
  const { saida, dadosDaMemoria } = calcularImpostoSeletivo({
    item,
    tratamentoClassificacao: vinculo,
    aliquotaImpostoSeletivo: tratamentoClassificacao.aliquotaImpostoSeletivo,
    dados: opcoes.dados,
  });
  registrarMemoria(opcoes.montarMemoria, {
    tipo: 'IMPOSTO_SELETIVO',
    tributo: TRIBUTOS.IS,
    tratamentoClassificacao: vinculo,
    saida,
    dadosDaMemoria,
    quantidade: item.impostoSeletivo.quantidade,
    unidade: item.impostoSeletivo.unidade,
    data,
    dados: opcoes.dados,
  });
  return saida;
}

/** Sem a habilitação geral, o IBS só é calculado para serviço (NBS) ou com alíquota nominal informada. */
function deveCalcularIbs(item, campoNominal, ibsHabilitado) {
  return ibsHabilitado || preenchido(item.nbs) || (item.aliquotasNominais?.[campoNominal] ?? null) !== null;
}

function vinculoDaMemoria({ tratamentoClassificacao }) {
  return tratamentoClassificacao.temDesoneracao
    ? tratamentoClassificacao.tratamentoClassificacaoCbsIbsDesoneracao
    : tratamentoClassificacao.tratamentoClassificacaoCbsIbs;
}

function calcularTributoCbsIbs(tributo, localizacao, base, opcoes) {
  const resultado = calcularCbsIbs({ ...base, ...localizacao, tributo });
  if (resultado === null) return null;
  registrarMemoria(opcoes.montarMemoria, {
    tipo: 'CBS_IBS',
    tributo,
    tratamentoClassificacao: base.vinculoDaMemoria,
    saida: resultado.saida,
    dadosDaMemoria: resultado.dadosDaMemoria,
    quantidade: base.item.quantidade,
    unidade: base.item.unidade,
    data: base.data,
    dados: opcoes.dados,
  });
  return resultado.saida;
}

/**
 * CBS, IBS estadual e IBS municipal, nesta ordem. O original os calcula em paralelo e, havendo
 * falha, relança a do primeiro na mesma ordem, de modo que o cálculo em sequência tem o mesmo
 * resultado.
 */
function calcularCbsIbsDoItem(preparado, impostoSeletivo, opcoes) {
  const { item, data, codigoUf, codigoMunicipio, tpEnteGov, pRedutor, tratamentoClassificacao } = preparado;
  const vazio = { cbs: null, ibsEstadual: null, ibsMunicipal: null };
  if (tratamentoClassificacao.tratamentoClassificacaoCbsIbs === null) return vazio;
  const ibsHabilitado = opcoes.ibsHabilitado ?? IBS_HABILITADO_POR_PADRAO;
  const base = {
    item,
    dados: opcoes.dados,
    data,
    tratamentoClassificacao: tratamentoClassificacao.tratamentoClassificacaoCbsIbs,
    temTributacaoRegular: tratamentoClassificacao.temDesoneracao,
    impostoSeletivoCalculado: valorImpostoSeletivo(impostoSeletivo),
    tpEnteGov,
    pRedutorCompraGov: pRedutor,
    vinculoDaMemoria: vinculoDaMemoria(preparado),
    monofasia: preparado.monofasia?.parametros ?? null,
  };
  const semLocal = { codigoUf: null, codigoMunicipio: null };
  return {
    cbs: calcularTributoCbsIbs(TRIBUTOS.CBS, semLocal, base, opcoes),
    ibsEstadual: deveCalcularIbs(item, 'ibsEstadual', ibsHabilitado)
      ? calcularTributoCbsIbs(TRIBUTOS.IBS_ESTADUAL, { ...semLocal, codigoUf }, base, opcoes)
      : null,
    ibsMunicipal: deveCalcularIbs(item, 'ibsMunicipal', ibsHabilitado)
      ? calcularTributoCbsIbs(TRIBUTOS.IBS_MUNICIPAL, { ...semLocal, codigoMunicipio }, base, opcoes)
      : null,
  };
}

/**
 * Tributos do item (grupo tribCalc do resultado): Imposto Seletivo e grupo IBSCBS.
 *
 * @param {import('./preparacao-item.js').ItemPreparado} preparado
 * @param {{ dados: object, ibsHabilitado?: boolean, montarMemoria?: MontarMemoria | null }} opcoes
 * @returns {{ IS: object | null, IBSCBS: object }}
 */
export function calcularTributosDoItem(preparado, opcoes) {
  const IS = calcularImpostoSeletivoDoItem(preparado, opcoes);
  const saidas = calcularCbsIbsDoItem(preparado, IS, opcoes);
  const contexto = { tpEnteGov: preparado.tpEnteGov, data: preparado.data, dados: opcoes.dados };
  return { IS, IBSCBS: montarIbsCbs(preparado.item, saidas, contexto) };
}
