import { resultadoNaoUnico } from './erros-de-consulta.js';

/**
 * Reproduz uma consulta de valor único: sem linha devolve nulo, com uma linha devolve a linha e
 * com mais de uma lança o erro de resultado não único.
 *
 * @template T
 * @param {ReadonlyArray<T>} linhas
 * @param {(quantidade: number) => Error} [erroSeMultiplas]
 * @returns {T | null}
 */
export function umOuNenhum(linhas, erroSeMultiplas = resultadoNaoUnico) {
  if (linhas.length > 1) throw erroSeMultiplas(linhas.length);
  return linhas[0] ?? null;
}
