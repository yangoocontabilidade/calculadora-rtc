import { fileURLToPath } from 'node:url';
import { carregarDados } from './carregador.js';
import { criarFonteArquivos } from './fonte-arquivos.js';
import { criarRepositorio } from './repositorio.js';

/** Pasta dos dados que acompanham o pacote: tabelas oficiais e alíquotas embutidas. */
export const PASTA_DOS_DADOS = fileURLToPath(new URL('../../dados/', import.meta.url));

/**
 * Carrega os dados que acompanham o pacote e devolve o repositório de consultas, pronto para a
 * opção `dados` das funções de cálculo. Lê arquivos do disco e, por isso, só funciona no Node.js;
 * no navegador, use uma fonte em memória.
 *
 * @param {{ verificarManifesto?: boolean }} [opcoes] repassadas a `carregarDados`
 */
export async function carregarDadosEmbutidos(opcoes) {
  return criarRepositorio(await carregarDados(criarFonteArquivos(PASTA_DOS_DADOS), opcoes));
}
