/**
 * Base do Imposto Seletivo sobre mercadorias.
 * @param {Record<string, any>} entrada campos já convertidos, com `anoFatoGerador`
 * @returns {{ baseCalculo: Decimal }}
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException
 */
export function calcularBaseImpostoSeletivoMercadorias(entrada: Record<string, any>): {
    baseCalculo: Decimal;
};
/**
 * Base de CBS e IBS sobre mercadorias.
 * @param {Record<string, any>} entrada campos já convertidos, com `anoFatoGerador`
 * @returns {{ baseCalculo: Decimal }}
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException
 */
export function calcularBaseCbsIbsMercadorias(entrada: Record<string, any>): {
    baseCalculo: Decimal;
};
/**
 * Base de cálculo simples de NFS-e (período de transição).
 * @param {Record<string, any>} entrada campos já convertidos, com `anoFatoGerador`
 * @returns {{ baseCalculo: Decimal }}
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException
 */
export function calcularBaseNfse(entrada: Record<string, any>): {
    baseCalculo: Decimal;
};
import { Decimal } from '../numerico/index.js';
