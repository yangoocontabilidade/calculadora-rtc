/**
 * Carrega os dados que acompanham o pacote, conferindo o hash de cada tabela contra o manifesto,
 * e devolve o repositório de consultas, pronto para a opção `dados` das funções de cálculo. Lê
 * arquivos do disco e, por isso, só funciona no Node.js; no navegador, use uma fonte em memória.
 *
 * @param {{ verificarManifesto?: boolean }} [opcoes] repassadas a `carregarDados`
 * @returns {Promise<ReturnType<typeof criarRepositorio>>}
 */
export function carregarDadosEmbutidos(opcoes?: {
    verificarManifesto?: boolean;
}): Promise<ReturnType<typeof criarRepositorio>>;
/**
 * Repositório dos dados que acompanham o pacote, carregado de forma síncrona na primeira chamada
 * e reaproveitado nas seguintes. É o que a entrada principal usa quando a opção `dados` não é
 * informada. Não confere o manifesto; para isso, use `carregarDadosEmbutidos`.
 *
 * @returns {ReturnType<typeof criarRepositorio>}
 */
export function dadosEmbutidos(): ReturnType<typeof criarRepositorio>;
/**
 * Pasta dos dados que acompanham o pacote: tabelas oficiais e alíquotas embutidas.
 * @type {string}
 */
export const PASTA_DOS_DADOS: string;
import { criarRepositorio } from './repositorio.js';
