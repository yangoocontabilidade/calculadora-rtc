/**
 * Contrato de fonte de dados. A fonte devolve o conteúdo de um arquivo do conjunto de dados
 * já interpretado como JSON e, opcionalmente, os bytes originais, usados na verificação do
 * manifesto. Qualquer ambiente (Node, navegador, teste) pode fornecer uma implementação.
 *
 * @typedef {object} FonteDeDados
 * @property {(nomeDoArquivo: string) => unknown | Promise<unknown>} ler
 *   Devolve o JSON do arquivo; falha se o arquivo não existir.
 * @property {(nomeDoArquivo: string) => Uint8Array | Promise<Uint8Array>} [lerBytes]
 *   Devolve o conteúdo exato do arquivo, quando a fonte o preserva.
 */

const codificador = new TextEncoder();

/**
 * Fonte em memória, útil em testes e em ambientes sem sistema de arquivos. Cada valor pode ser
 * o JSON já interpretado ou o texto do arquivo. Só quando todos são texto a fonte oferece a
 * leitura de bytes e, com ela, a verificação do manifesto.
 *
 * @param {Record<string, unknown>} arquivos nome do arquivo para conteúdo
 * @returns {FonteDeDados}
 */
export function criarFonteEmMemoria(arquivos) {
  const obter = (nome) => {
    if (!Object.hasOwn(arquivos, nome)) {
      throw new Error(`Arquivo ausente na fonte em memória: ${nome}`);
    }
    return arquivos[nome];
  };
  const fonte = {
    ler(nome) {
      const conteudo = obter(nome);
      return typeof conteudo === 'string' ? JSON.parse(conteudo) : conteudo;
    },
  };
  if (Object.values(arquivos).every((conteudo) => typeof conteudo === 'string')) {
    fonte.lerBytes = (nome) => codificador.encode(obter(nome));
  }
  return fonte;
}
