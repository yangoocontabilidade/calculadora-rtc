/**
 * Bases do regime geral, do Imposto Seletivo e do Simples Nacional a partir dos componentes de
 * NF-e ou NFC-e. Componente nulo ou zero é ignorado; componente informado fora do contexto gera
 * aviso. Os avisos seguem a ordem de declaração dos componentes (no original a ordem varia entre
 * execuções). Não há verificação de base negativa.
 *
 * @param {object} contexto
 * @param {Record<string, Decimal | null | undefined>} contexto.componentes
 * @param {number} contexto.ano
 * @param {string | null} contexto.natureza `BEM`, `SERVICO` ou nulo
 * @param {number | null} contexto.tipoDocumento
 * @returns {{ baseRG: Decimal, baseIS: Decimal, baseSN: Decimal, avisos: string[] }} bases com escala 8
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException se o documento não é 55 nem 65
 */
export function calcularBasesDosComponentes({ componentes, ano, natureza, tipoDocumento }: {
    componentes: Record<string, Decimal | null | undefined>;
    ano: number;
    natureza: string | null;
    tipoDocumento: number | null;
}): {
    baseRG: Decimal;
    baseIS: Decimal;
    baseSN: Decimal;
    avisos: string[];
};
import { Decimal } from '../numerico/index.js';
