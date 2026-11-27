import { Decimal } from './decimal.js';

/** Escala dos resultados intermediários de todo o cálculo. O modo é sempre o de empate para o par. */
export const PRECISAO_INTERNA = 8;

export const CEM = Decimal.CEM;

const algumAusente = (...valores) => valores.some((valor) => valor === null || valor === undefined);

// Os auxiliares de arredondamento, divisão, multiplicação e subtração devolvem null quando algum
// operando é ausente, como no original, e arredondam o resultado à precisão interna.

/** @param {Decimal | null} valor @returns {Decimal | null} */
export function arredondarInterno(valor) {
  return algumAusente(valor) ? null : valor.arredondar(PRECISAO_INTERNA);
}

/** @param {Decimal | null} valor @returns {Decimal | null} valor / 100 */
export function dividirPorCem(valor) {
  return algumAusente(valor) ? null : valor.dividirComEscala(CEM, PRECISAO_INTERNA);
}

/** @param {Decimal | null} dividendo @param {Decimal | null} divisor @returns {Decimal | null} */
export function dividir(dividendo, divisor) {
  return algumAusente(dividendo, divisor) ? null : dividendo.dividirComEscala(divisor, PRECISAO_INTERNA);
}

/** @param {Decimal | null} a @param {Decimal | null} b @returns {Decimal | null} */
export function multiplicar(a, b) {
  return algumAusente(a, b) ? null : a.multiplicar(b).arredondar(PRECISAO_INTERNA);
}

/** @param {Decimal | null} a @param {Decimal | null} b @returns {Decimal | null} a - b */
export function subtrair(a, b) {
  return algumAusente(a, b) ? null : a.subtrair(b).arredondar(PRECISAO_INTERNA);
}

/** Multiplicação exata, sem arredondamento. */
export function multiplicarPorCem(valor) {
  return algumAusente(valor) ? null : valor.multiplicar(CEM);
}

/** Soma exata, sem arredondamento intermediário. */
export function totalizar(valores) {
  return Decimal.somar(valores);
}
