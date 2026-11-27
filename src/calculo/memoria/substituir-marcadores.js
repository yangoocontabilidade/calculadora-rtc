const ABRE = '[';
const FECHA = ']';

/**
 * @typedef {object} Trecho
 * @property {string | null} texto trecho literal, ou nulo quando o trecho é um marcador
 * @property {string | null} chave nome do marcador, ou nulo quando o trecho é literal
 */

const literal = (texto) => ({ texto, chave: null });
const marcador = (chave) => ({ texto: null, chave });

/**
 * Decompõe o modelo em trechos literais e marcadores `[chave]`. Um `[` sem `]` posterior encerra a
 * decomposição e o restante do modelo vira literal, colchete incluído.
 *
 * @param {string} modelo
 * @returns {Trecho[]}
 */
export function decomporModelo(modelo) {
  const trechos = [];
  let inicio = 0;
  while (inicio < modelo.length) {
    const abertura = modelo.indexOf(ABRE, inicio);
    const fechamento = abertura < 0 ? -1 : modelo.indexOf(FECHA, abertura + 1);
    if (fechamento < 0) {
      trechos.push(literal(modelo.substring(inicio)));
      break;
    }
    if (abertura > inicio) trechos.push(literal(modelo.substring(inicio, abertura)));
    trechos.push(marcador(modelo.substring(abertura + 1, fechamento)));
    inicio = fechamento + 1;
  }
  return trechos;
}

/**
 * Substitui cada marcador `[chave]` pelo valor correspondente. Marcador sem valor vira texto vazio.
 * Modelo sem `[` é devolvido como veio.
 *
 * @param {string} modelo
 * @param {Readonly<Record<string, string>>} valores
 * @returns {string}
 */
export function substituirMarcadores(modelo, valores) {
  if (!modelo.includes(ABRE)) return modelo;
  return decomporModelo(modelo)
    .map((trecho) => (trecho.chave === null ? trecho.texto : valorDoMarcador(valores, trecho.chave)))
    .join('');
}

function valorDoMarcador(valores, chave) {
  return Object.hasOwn(valores, chave) ? valores[chave] : '';
}
