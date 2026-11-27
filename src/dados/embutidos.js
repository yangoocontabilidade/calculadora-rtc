import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { carregarDados, carregarDadosSincrono } from './carregador.js';
import { criarFonteArquivos } from './fonte-arquivos.js';
import { criarRepositorio } from './repositorio.js';

/**
 * Pasta dos dados que acompanham o pacote: tabelas oficiais e alíquotas embutidas.
 * @type {string}
 */
export const PASTA_DOS_DADOS = fileURLToPath(new URL('../../dados/', import.meta.url));

/**
 * Carrega os dados que acompanham o pacote, conferindo o hash de cada tabela contra o manifesto,
 * e devolve o repositório de consultas, pronto para a opção `dados` das funções de cálculo. Lê
 * arquivos do disco e, por isso, só funciona no Node.js; no navegador, use uma fonte em memória.
 *
 * @param {{ verificarManifesto?: boolean }} [opcoes] repassadas a `carregarDados`
 * @returns {Promise<ReturnType<typeof criarRepositorio>>}
 */
export async function carregarDadosEmbutidos(opcoes) {
  return criarRepositorio(await carregarDados(criarFonteArquivos(PASTA_DOS_DADOS), opcoes));
}

/** @type {ReturnType<typeof criarRepositorio> | null} */
let repositorioEmbutido = null;

/**
 * Repositório dos dados que acompanham o pacote, carregado de forma síncrona na primeira chamada
 * e reaproveitado nas seguintes. É o que a entrada principal usa quando a opção `dados` não é
 * informada. Não confere o manifesto; para isso, use `carregarDadosEmbutidos`.
 *
 * @returns {ReturnType<typeof criarRepositorio>}
 */
export function dadosEmbutidos() {
  repositorioEmbutido ??= criarRepositorio(
    carregarDadosSincrono((nome) => JSON.parse(readFileSync(join(PASTA_DOS_DADOS, nome), 'utf8'))),
  );
  return repositorioEmbutido;
}
