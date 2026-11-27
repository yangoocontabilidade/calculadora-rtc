const MARCADOR = /\{(\w+)\}/g;

/**
 * Nomes dos parâmetros de um modelo de mensagem, na ordem de primeira aparição.
 * @param {string} modelo
 * @returns {string[]}
 */
export function nomesDosParametros(modelo) {
  return [...new Set([...modelo.matchAll(MARCADOR)].map(([, nome]) => nome))];
}

/**
 * Texto de um valor como o `%s` e o `%d` do original o produzem: ausente vira "null", datas
 * viram AAAA-MM-DD e listas usam a notação `[a, b]`.
 * @param {unknown} valor
 * @returns {string}
 */
export function formatarValor(valor) {
  if (valor === null || valor === undefined) return 'null';
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  if (Array.isArray(valor)) return `[${valor.map(formatarValor).join(', ')}]`;
  return String(valor);
}

/**
 * Substitui os parâmetros nomeados do modelo. Um parâmetro que não foi informado é erro de programação,
 * e um valor nulo é aceito e aparece como "null".
 * @param {string} modelo
 * @param {Record<string, unknown>} parametros
 * @returns {string}
 */
export function montarMensagem(modelo, parametros) {
  const ausentes = nomesDosParametros(modelo).filter((nome) => !(nome in parametros));
  if (ausentes.length > 0) {
    throw new TypeError(`Parâmetros ausentes para a mensagem: ${ausentes.join(', ')}`);
  }
  return modelo.replace(MARCADOR, (_, nome) => formatarValor(parametros[nome]));
}
