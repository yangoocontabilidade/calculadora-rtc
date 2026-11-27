import { aliquotasParaJson } from '../aliquotas/resolvedor.js';
import { ErroEstruturaEntrada, criarErro } from '../erros/index.js';
import { dataDoFatoGerador, tipoEnteDaOperacao } from './entrada.js';
import { criarValidadorDeEstrutura } from './estrutura/validacao.js';
import { monofasiaParaJson } from './monofasia-do-item.js';
import { prepararItem } from './preparacao-item.js';
import { calcularTributosDoItem } from './tributos-do-item.js';
import { totalizarOperacao } from './totais.js';

/**
 * Opções do cálculo da operação.
 * @typedef {object} OpcoesDoCalculo
 * @property {ReturnType<typeof import('../dados/index.js').criarRepositorio>} dados
 * @property {boolean} [ibsHabilitado] calcula sempre o IBS; o padrão é o do perfil local do original (verdadeiro)
 * @property {import("./tributos-do-item.js").MontarMemoria | null} [montarMemoria] ausente usa a memória padrão; null desliga
 * @property {import('./observabilidade.js').ValidadorDeEstrutura | null} [validador] validação de estrutura da
 *   entrada; ausente usa a equivalente às anotações do original, null desliga
 */

/** Validador informado nas opções, o padrão quando ausente, ou nulo quando desligado. */
export function validadorDasOpcoes(opcoes) {
  return opcoes.validador === undefined ? criarValidadorDeEstrutura() : opcoes.validador;
}

/** Cópia rasa da operação com a UF resolvida pelo município quando não foi informada. */
export function resolverLocalidade(entrada, dados) {
  const operacao = { ...entrada };
  if (operacao.uf === null || operacao.uf === undefined) operacao.uf = dados.buscarUfPorMunicipio(operacao.municipio);
  dados.validarUf(operacao.uf);
  dados.validarMunicipio(operacao.municipio, operacao.uf);
  return operacao;
}

/**
 * Itens com o mesmo número são recusados. A calculadora oficial os aceita, calcula e soma nos
 * totais, o que torna ambígua a referência ao item na resposta.
 */
function validarNumerosDosItens(itens) {
  const vistos = new Set();
  for (const item of itens ?? []) {
    const numero = item?.numero;
    if (numero === null || numero === undefined) continue;
    if (vistos.has(numero)) throw criarErro('ErroGenericoValidacaoException', { mensagem: `Número de item repetido: ${numero}` });
    vistos.add(numero);
  }
}

/**
 * Validações da operação que antecedem os itens: números de item, UF, município, data do fato
 * gerador e tipo de documento fiscal.
 *
 * @param {object} entrada operação lida por `lerOperacaoJson`
 * @param {object} dados repositório
 * @returns {{ operacao: object, data: string, tipoDfe: object | null }}
 */
export function prepararOperacao(entrada, dados) {
  validarNumerosDosItens(entrada.itens);
  const operacao = resolverLocalidade(entrada, dados);
  const data = dataDoFatoGerador(operacao);
  return { operacao, data, tipoDfe: dados.buscarTipoDfePorTipo(operacao.tpDoc, data) };
}

/** Grupo oper do resultado: a compra governamental com o redutor vigente. */
export function montarOperacaoDeConsumo(operacao, data, dados) {
  const compra = operacao.gCompraGov;
  if (compra === null || compra === undefined) return null;
  return {
    gCompraGov: {
      tpEnteGov: compra.tpEnteGov,
      pRedutor: dados.buscarValorRedutorCompraGovernamental(tipoEnteDaOperacao(operacao), data),
      tpOperGov: compra.tpOperGov,
    },
  };
}

/** Tributos de um item: preparação e cálculo. */
export function calcularItem({ operacao, item, data, tipoDfe }, opcoes) {
  return calcularItemDetalhado({ operacao, item, data, tipoDfe }, opcoes).tribCalc;
}

/** Tributos do item com as alíquotas aplicadas e a indicação de cálculo simulado. */
export function calcularItemDetalhado({ operacao, item, data, tipoDfe }, opcoes) {
  const preparado = prepararItem({ operacao, item, data, tipoDfe, dados: opcoes.dados });
  const impostoSeletivo = preparado.tratamentoClassificacao.aliquotaImpostoSeletivo;
  return {
    tribCalc: calcularTributosDoItem(preparado, opcoes),
    aliquotasAplicadas: preparado.aliquotasAplicadas,
    monofasia: preparado.monofasia?.aplicadas ?? null,
    impostoSeletivo,
    simulado: preparado.simulado || impostoSeletivo?.origem?.situacao === 'MP_EFEITOS_FUTUROS',
  };
}

const ORIGEM_DO_CADASTRO = Object.freeze({ situacao: 'OFICIAL', fundamentacao: 'Tabelas da calculadora oficial', fonte: null });

/** Alíquota do Imposto Seletivo aplicada ao item em formato JSON, ou nulo sem Imposto Seletivo. */
function impostoSeletivoParaJson(aliquota) {
  if (aliquota === null || aliquota === undefined) return null;
  const origem = aliquota.origem ?? ORIGEM_DO_CADASTRO;
  return {
    adValorem: aliquota.aliquotaAdValorem?.paraTextoPlano() ?? null,
    adRem: aliquota.aliquotaAdRem?.paraTextoPlano() ?? null,
    situacao: origem.situacao,
    fundamentacao: origem.fundamentacao,
    fonte: origem.fonte,
  };
}

/** Alíquotas aplicadas a um item em formato JSON, com os decimais em texto. */
export const aliquotasAplicadasParaJson = (nObj, aliquotas, impostoSeletivo = null, monofasia = null) => ({
  nObj,
  ...aliquotasParaJson(aliquotas),
  impostoSeletivo: impostoSeletivoParaJson(impostoSeletivo),
  monofasia: monofasiaParaJson(monofasia),
});

/** Ordem crescente de nObj com nulos primeiro; a ordenação é estável. */
export function compararNumeroDoObjeto(a, b) {
  if (a.nObj === b.nObj) return 0;
  if (a.nObj === null || a.nObj === undefined) return -1;
  if (b.nObj === null || b.nObj === undefined) return 1;
  return a.nObj - b.nObj;
}

/**
 * Calcula os tributos da operação no modo normal. A estrutura da entrada é validada antes de tudo;
 * depois, o primeiro erro interrompe o cálculo e, com vários itens inválidos, vale o erro do
 * primeiro item na ordem de entrada.
 *
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {OpcoesDoCalculo} opcoes
 * @returns {{ oper: object | null, objetos: object[], total: object }} resultado com os nomes de campo do ROC
 * @throws {ErroEstruturaEntrada} violações de estrutura
 */
export function calcularTributos(entrada, opcoes) {
  return calcularTributosDetalhado(entrada, opcoes).resultado;
}

/**
 * Mesmo cálculo de {@link calcularTributos}, devolvendo também as alíquotas gerais aplicadas a
 * cada item, com a situação e a fundamentação de cada uma.
 *
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {OpcoesDoCalculo} opcoes
 */
export function calcularTributosDetalhado(entrada, opcoes) {
  const { dados } = opcoes;
  const violacoes = validadorDasOpcoes(opcoes)?.validarOperacao?.(entrada) ?? [];
  if (violacoes.length > 0) throw new ErroEstruturaEntrada(violacoes);
  const { operacao, data, tipoDfe } = prepararOperacao(entrada, dados);
  const calculados = operacao.itens.map((item) => {
    const calculo = calcularItemDetalhado({ operacao, item, data, tipoDfe }, opcoes);
    return {
      objeto: { nObj: item.numero, tribCalc: calculo.tribCalc, calculoSimulado: calculo.simulado },
      aliquotas: aliquotasAplicadasParaJson(item.numero, calculo.aliquotasAplicadas, calculo.impostoSeletivo, calculo.monofasia),
    };
  });
  const objetos = calculados.map((calculado) => calculado.objeto).sort(compararNumeroDoObjeto);
  const aliquotasAplicadas = calculados.map((calculado) => calculado.aliquotas).sort(compararNumeroDoObjeto);
  return {
    resultado: {
      oper: montarOperacaoDeConsumo(operacao, data, dados),
      objetos,
      total: totalizarOperacao(objetos),
    },
    aliquotasAplicadas,
  };
}
