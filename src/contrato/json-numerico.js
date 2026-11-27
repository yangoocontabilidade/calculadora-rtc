import { Decimal } from '../numerico/index.js';

/**
 * Texto JSON em que cada `Decimal` é escrito como número, com a forma textual do `BigDecimal`
 * (por exemplo `80.00`, `0E-8`), como o original faz nos campos sem serializador próprio. Campos
 * indefinidos são omitidos; nulos são escritos.
 *
 * @param {unknown} valor
 * @returns {string}
 */
export function paraJsonComDecimais(valor) {
  if (valor instanceof Decimal) return valor.paraTexto();
  if (valor === null) return 'null';
  if (Array.isArray(valor)) return `[${valor.map((elemento) => (elemento === undefined ? 'null' : paraJsonComDecimais(elemento))).join(',')}]`;
  if (typeof valor === 'object') {
    const pares = Object.entries(valor)
      .filter(([, filho]) => filho !== undefined)
      .map(([chave, filho]) => `${JSON.stringify(chave)}:${paraJsonComDecimais(filho)}`);
    return `{${pares.join(',')}}`;
  }
  return JSON.stringify(valor);
}
