/**
 * Garante que a data de referência está no formato `yyyy-MM-dd`, o mesmo em que as tabelas
 * guardam suas vigências, de modo que a comparação de texto coincide com a cronológica.
 *
 * @param {string} data
 * @returns {string}
 */
export function exigirData(data: string): string;
/**
 * Vigência inclusiva nos dois extremos, com fim nulo para vigência aberta. Início nulo nunca
 * é vigente, como na comparação SQL com nulo.
 *
 * @param {{ inicioVigencia: string | null, fimVigencia: string | null }} linha
 * @param {string} data
 */
export function vigente(linha: {
    inicioVigencia: string | null;
    fimVigencia: string | null;
}, data: string): boolean;
/**
 * Vigência das consultas que escrevem o intervalo com `COALESCE`: início nulo equivale a texto
 * vazio e, portanto, a vigência já iniciada.
 *
 * @param {{ inicioVigencia: string | null, fimVigencia: string | null }} linha
 * @param {string} data
 */
export function vigenteComInicioAberto(linha: {
    inicioVigencia: string | null;
    fimVigencia: string | null;
}, data: string): boolean;
/**
 * `codigoDaTabela` é prefixo de `codigo` quando é igual ao início de `codigo` com o mesmo
 * comprimento. Código ausente nunca casa. Sem normalização e com diferença entre maiúsculas
 * e minúsculas.
 *
 * @param {string} codigoDaTabela
 * @param {string | null | undefined} codigo
 */
export function ehPrefixo(codigoDaTabela: string, codigo: string | null | undefined): boolean;
/**
 * Agrupa linhas por chave, preservando a ordem de leitura dentro de cada grupo.
 *
 * @template T
 * @param {ReadonlyArray<T>} linhas
 * @param {(linha: T) => unknown} chave
 * @returns {Map<unknown, T[]>}
 */
export function agruparPor<T>(linhas: ReadonlyArray<T>, chave: (linha: T) => unknown): Map<unknown, T[]>;
/**
 * Índice de linhas por código, para achar as linhas cujo código é prefixo de um código dado.
 *
 * @template T
 * @param {ReadonlyArray<T>} linhas
 * @param {(linha: T) => string} codigoDe
 */
export function criarIndicePorPrefixo<T>(linhas: ReadonlyArray<T>, codigoDe: (linha: T) => string): {
    /**
     * Linhas cujo código é prefixo de `codigo`, do prefixo mais longo para o mais curto. Entre
     * linhas de mesmo comprimento vale a ordem de leitura da tabela.
     * @param {string | null | undefined} codigo
     * @returns {T[]}
     */
    candidatas(codigo: string | null | undefined): T[];
};
