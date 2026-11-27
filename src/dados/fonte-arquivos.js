import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Fonte de dados que lê os arquivos JSON de uma pasta. É a única parte do módulo de dados que
 * depende do Node.
 *
 * @param {string} pasta caminho da pasta que contém os arquivos, por exemplo a pasta `dados`
 * @returns {import('./fonte.js').FonteDeDados}
 */
export function criarFonteArquivos(pasta) {
  const lerBytes = async (nome) => new Uint8Array(await readFile(join(pasta, nome)));
  return {
    lerBytes,
    async ler(nome) {
      return JSON.parse(new TextDecoder().decode(await lerBytes(nome)));
    },
  };
}
