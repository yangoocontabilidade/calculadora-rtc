/**
 * Nomes dos parâmetros de um modelo de mensagem, na ordem de primeira aparição.
 * @param {string} modelo
 * @returns {string[]}
 */
export function nomesDosParametros(modelo: string): string[];
/**
 * Texto de um valor como o `%s` e o `%d` do original o produzem: ausente vira "null", datas
 * viram AAAA-MM-DD e listas usam a notação `[a, b]`.
 * @param {unknown} valor
 * @returns {string}
 */
export function formatarValor(valor: unknown): string;
/**
 * Substitui os parâmetros nomeados do modelo. Um parâmetro que não foi informado é erro de programação,
 * e um valor nulo é aceito e aparece como "null".
 * @param {string} modelo
 * @param {Record<string, unknown>} parametros
 * @returns {string}
 */
export function montarMensagem(modelo: string, parametros: Record<string, unknown>): string;
