import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { carregarDados, criarRepositorio } from '../../../src/dados/index.js';
import { criarFonteArquivos } from '../../../src/dados/fonte-arquivos.js';
import { lerOperacaoJson } from '../../../src/operacao/index.js';

const PASTA_DADOS = fileURLToPath(new URL('../../../dados', import.meta.url));
const PASTA_CORPUS = fileURLToPath(new URL('../../corpus/', import.meta.url));

/**
 * Clone local da calculadora oficial, indicado pela variável CALCULADORA_OFICIAL. Sem ela, os
 * testes que comparam com os arquivos do repositório oficial são pulados.
 */
export const RAIZ_OFICIAL = process.env.CALCULADORA_OFICIAL || null;

export const oficialDisponivel = () => RAIZ_OFICIAL !== null && existsSync(join(RAIZ_OFICIAL, 'src'));

let repositorio;

/** Repositório de consultas sobre os dados reais, carregado uma única vez. */
export function carregarRepositorio() {
  repositorio ??= carregarDados(criarFonteArquivos(PASTA_DADOS)).then(criarRepositorio);
  return repositorio;
}

/** Lê uma entrada do corpus (caminho relativo a test/corpus) como operação do motor. */
export async function lerEntradaDoCorpus(caminho) {
  return lerOperacaoJson(await readFile(join(PASTA_CORPUS, caminho), 'utf8'));
}

/** Lê um arquivo do clone oficial, pelo caminho relativo à raiz do repositório. */
export async function lerArquivoOficial(caminho) {
  return readFile(join(RAIZ_OFICIAL, caminho), 'utf8');
}

export async function lerLiterais() {
  return JSON.parse(await readFile(join(PASTA_CORPUS, 'literais.json'), 'utf8')).literais;
}
