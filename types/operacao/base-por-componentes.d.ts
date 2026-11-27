/** O grupo tem ao menos um componente informado, ainda que zero. */
export function possuiComponentes(componentes: any): boolean;
/**
 * Bases do item calculadas a partir dos componentes. Os avisos de componente ignorado são
 * descartados, como no cálculo da operação do original.
 *
 * @param {Record<string, import('../numerico/index.js').Decimal | null>} componentes
 * @param {number} ano
 * @param {string | null} natureza `BEM`, `SERVICO` ou nulo
 * @param {number | null} tipoDocumento
 * @returns {{ baseRG: import('../numerico/index.js').Decimal, baseIS: import('../numerico/index.js').Decimal,
 *   baseSN: import('../numerico/index.js').Decimal }}
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException se o documento não é 55 nem 65
 */
export function calcularBasesPorComponentes(componentes: Record<string, import("../numerico/index.js").Decimal | null>, ano: number, natureza: string | null, tipoDocumento: number | null): {
    baseRG: import("../numerico/index.js").Decimal;
    baseIS: import("../numerico/index.js").Decimal;
    baseSN: import("../numerico/index.js").Decimal;
};
import { ELEMENTOS_DA_BASE } from '../bases/elementos.js';
import { NATUREZAS } from '../bases/elementos.js';
export { ELEMENTOS_DA_BASE, NATUREZAS };
