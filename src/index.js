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

/** Opções com os dados embutidos quando a opção `dados` não foi informada. */
const comDados = (opcoes = {}) => (opcoes.dados === undefined || opcoes.dados === null ? { ...opcoes, dados: dadosEmbutidos() } : opcoes);

/** `calcularOperacao` com `dados` opcional. */
export const calcularOperacao = (entrada, opcoes) => calcularOperacaoComDados(entrada, comDados(opcoes));

/** `calcularOperacaoComObservabilidade` com `dados` opcional. */
export const calcularOperacaoComObservabilidade = (entrada, opcoes) =>
  calcularOperacaoComObservabilidadeComDados(entrada, comDados(opcoes));

/** `calcularTributos` com `dados` opcional. */
export const calcularTributos = (entrada, opcoes) => calcularTributosComDados(entrada, comDados(opcoes));

/** `calcularTributosComObservabilidade` com `dados` opcional. */
export const calcularTributosComObservabilidade = (entrada, opcoes) =>
  calcularTributosComObservabilidadeComDados(entrada, comDados(opcoes));

/** `calcularPedagioDaEntrada` com `dados` opcional. */
export const calcularPedagioDaEntrada = (entrada, opcoes) => calcularPedagioDaEntradaComDados(entrada, comDados(opcoes));

/** `criarServicoDeDadosAbertos` com os dados embutidos quando não informados. */
export const criarServicoDeDadosAbertos = (dados) => criarServicoDeDadosAbertosComDados(dados ?? dadosEmbutidos());
