/**
 * Fonte em memória, útil em testes e em ambientes sem sistema de arquivos. Cada valor pode ser
 * o JSON já interpretado ou o texto do arquivo. Só quando todos são texto a fonte oferece a
 * leitura de bytes e, com ela, a verificação do manifesto.
 *
 * @param {Record<string, unknown>} arquivos nome do arquivo para conteúdo
 * @returns {FonteDeDados}
 */
export function criarFonteEmMemoria(arquivos: Record<string, unknown>): FonteDeDados;
/**
 * Contrato de fonte de dados. A fonte devolve o conteúdo de um arquivo do conjunto de dados
 * já interpretado como JSON e, opcionalmente, os bytes originais, usados na verificação do
 * manifesto. Qualquer ambiente (Node, navegador, teste) pode fornecer uma implementação.
 */
export type FonteDeDados = {
    /**
     *   Devolve o JSON do arquivo; falha se o arquivo não existir.
     */
    ler: (nomeDoArquivo: string) => unknown | Promise<unknown>;
    /**
     * Devolve o conteúdo exato do arquivo, quando a fonte o preserva.
     */
    lerBytes?: (nomeDoArquivo: string) => Uint8Array | Promise<Uint8Array>;
};
