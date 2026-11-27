/** @param {Decimal | null} valor @returns {Decimal | null} */
export function arredondarInterno(valor: Decimal | null): Decimal | null;
/** @param {Decimal | null} valor @returns {Decimal | null} valor / 100 */
export function dividirPorCem(valor: Decimal | null): Decimal | null;
/** @param {Decimal | null} dividendo @param {Decimal | null} divisor @returns {Decimal | null} */
export function dividir(dividendo: Decimal | null, divisor: Decimal | null): Decimal | null;
/** @param {Decimal | null} a @param {Decimal | null} b @returns {Decimal | null} */
export function multiplicar(a: Decimal | null, b: Decimal | null): Decimal | null;
/** @param {Decimal | null} a @param {Decimal | null} b @returns {Decimal | null} a - b */
export function subtrair(a: Decimal | null, b: Decimal | null): Decimal | null;
/** Multiplicação exata, sem arredondamento. */
export function multiplicarPorCem(valor: any): any;
/** Soma exata, sem arredondamento intermediário. */
export function totalizar(valores: any): Decimal;
/** Escala dos resultados intermediários de todo o cálculo. O modo é sempre o de empate para o par. */
export const PRECISAO_INTERNA: 8;
export const CEM: Decimal;
import { Decimal } from './decimal.js';
