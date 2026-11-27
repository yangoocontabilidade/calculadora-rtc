// Ponto de entrada principal para o Node.js: o mesmo do navegador, mais os dados que acompanham o
// pacote. Nas funções abaixo, a opção `dados` é dispensável: sem ela, os dados embutidos são
// carregados na primeira chamada e reaproveitados nas seguintes.

import {
  calcularOperacao as calcularOperacaoComDados,
  calcularOperacaoComObservabilidade as calcularOperacaoComObservabilidadeComDados,
  calcularTributos as calcularTributosComDados,
  calcularTributosComObservabilidade as calcularTributosComObservabilidadeComDados,
} from './operacao/index.js';
import { calcularPedagioDaEntrada as calcularPedagioDaEntradaComDados } from './pedagio/index.js';
import { criarServicoDeDadosAbertos as criarServicoDeDadosAbertosComDados } from './dados-abertos/index.js';
import { dadosEmbutidos } from './dados/embutidos.js';

export * from './index.navegador.js';
export { carregarDadosEmbutidos, dadosEmbutidos, PASTA_DOS_DADOS } from './dados/embutidos.js';

/** @typedef {ReturnType<typeof dadosEmbutidos>} Repositorio */

/**
 * Opções do cálculo com `dados` opcional.
 * @typedef {Omit<import('./operacao/calculadora.js').OpcoesDoCalculo, 'dados'> & { dados?: Repositorio | null, baseUrl?: string }} OpcoesComDadosOpcionais
 */

/**
 * @template {{ dados?: Repositorio | null }} T
 * @param {T | undefined} opcoes
 * @returns {T & { dados: Repositorio }}
 */
function comDados(opcoes) {
  const informadas = opcoes ?? /** @type {T} */ ({});
  if (informadas.dados !== undefined && informadas.dados !== null) return /** @type {T & { dados: Repositorio }} */ (informadas);
  return { ...informadas, dados: dadosEmbutidos() };
}

/**
 * Calcula a operação; sem `dados`, usa os dados embutidos.
 * @param {import('./operacao/entrada.js').OperacaoDeEntrada} entrada operação lida por `lerOperacaoJson`
 * @param {OpcoesComDadosOpcionais} [opcoes]
 */
export const calcularOperacao = (entrada, opcoes) => calcularOperacaoComDados(entrada, comDados(opcoes));

/**
 * Calcula a operação no modo de observabilidade, com o aviso de dados simulados; sem `dados`, usa os dados embutidos.
 * @param {import('./operacao/entrada.js').OperacaoDeEntrada} entrada
 * @param {OpcoesComDadosOpcionais} [opcoes]
 */
export const calcularOperacaoComObservabilidade = (entrada, opcoes) =>
  calcularOperacaoComObservabilidadeComDados(entrada, comDados(opcoes));

/**
 * Calcula os tributos da operação; sem `dados`, usa os dados embutidos.
 * @param {import('./operacao/entrada.js').OperacaoDeEntrada} entrada
 * @param {OpcoesComDadosOpcionais} [opcoes]
 */
export const calcularTributos = (entrada, opcoes) => calcularTributosComDados(entrada, comDados(opcoes));

/**
 * Calcula os tributos no modo de observabilidade; sem `dados`, usa os dados embutidos.
 * @param {import('./operacao/entrada.js').OperacaoDeEntrada} entrada
 * @param {OpcoesComDadosOpcionais} [opcoes]
 */
export const calcularTributosComObservabilidade = (entrada, opcoes) =>
  calcularTributosComObservabilidadeComDados(entrada, comDados(opcoes));

/**
 * Calcula a CBS e o IBS do pedágio a partir do JSON de entrada; sem `dados`, usa os dados embutidos.
 * @param {Record<string, any>} entrada
 * @param {{ dados?: Repositorio | null, validar?: boolean, mensagens?: Record<string, string> }} [opcoes]
 */
export const calcularPedagioDaEntrada = (entrada, opcoes) => calcularPedagioDaEntradaComDados(entrada, comDados(opcoes));

/**
 * Serviço de dados abertos; sem `dados`, usa os dados embutidos.
 * @param {Repositorio | null} [dados]
 */
export const criarServicoDeDadosAbertos = (dados) => criarServicoDeDadosAbertosComDados(dados ?? dadosEmbutidos());
