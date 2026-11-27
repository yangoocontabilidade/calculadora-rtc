/**
 * Reproduz uma consulta de valor único: sem linha devolve nulo, com uma linha devolve a linha e
 * com mais de uma lança o erro de resultado não único.
 *
 * @template T
 * @param {ReadonlyArray<T>} linhas
 * @param {(quantidade: number) => Error} [erroSeMultiplas]
 * @returns {T | null}
 */
export function umOuNenhum<T>(linhas: ReadonlyArray<T>, erroSeMultiplas?: (quantidade: number) => Error): T | null;
