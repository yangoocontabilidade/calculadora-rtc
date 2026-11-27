/**
 * Fonte de dados que lê os arquivos JSON de uma pasta. É a única parte do módulo de dados que
 * depende do Node.
 *
 * @param {string} pasta caminho da pasta que contém os arquivos, por exemplo a pasta `dados`
 * @returns {import('./fonte.js').FonteDeDados}
 */
export function criarFonteArquivos(pasta: string): import("./fonte.js").FonteDeDados;
