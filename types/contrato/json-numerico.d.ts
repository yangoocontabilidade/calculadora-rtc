/**
 * Texto JSON em que cada `Decimal` é escrito como número, com a forma textual do `BigDecimal`
 * (por exemplo `80.00`, `0E-8`), como o original faz nos campos sem serializador próprio. Campos
 * indefinidos são omitidos; nulos são escritos.
 *
 * @param {unknown} valor
 * @returns {string}
 */
export function paraJsonComDecimais(valor: unknown): string;
