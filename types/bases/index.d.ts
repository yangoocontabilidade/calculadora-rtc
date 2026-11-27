/**
 * Base unificada de NF-e e NFC-e por componentes.
 * @param {object} bruto entrada lida do JSON (`anoFatoGerador`, `tipoDocumento`, `natureza`, `componentes`)
 * @param {OpcoesDaBase} [opcoes]
 * @returns {{ baseRG: import('../numerico/index.js').Decimal, baseIS: import('../numerico/index.js').Decimal,
 *   baseSN: import('../numerico/index.js').Decimal, avisos: string[] }}
 */
export function calcularBaseUnificada(bruto: object, opcoes?: OpcoesDaBase): {
    baseRG: import("../numerico/index.js").Decimal;
    baseIS: import("../numerico/index.js").Decimal;
    baseSN: import("../numerico/index.js").Decimal;
    avisos: string[];
};
/**
 * Base do Imposto Seletivo sobre mercadorias.
 * @param {object} bruto
 * @param {OpcoesDaBase} [opcoes]
 * @returns {{ baseCalculo: import('../numerico/index.js').Decimal }}
 */
export function calcularBaseIsMercadorias(bruto: object, opcoes?: OpcoesDaBase): {
    baseCalculo: import("../numerico/index.js").Decimal;
};
/**
 * Base de CBS e IBS sobre mercadorias.
 * @param {object} bruto
 * @param {OpcoesDaBase} [opcoes]
 * @returns {{ baseCalculo: import('../numerico/index.js').Decimal }}
 */
export function calcularBaseCbsIbsMercadoriasDaEntrada(bruto: object, opcoes?: OpcoesDaBase): {
    baseCalculo: import("../numerico/index.js").Decimal;
};
/**
 * Base de cálculo simples de NFS-e.
 * @param {object} bruto
 * @param {OpcoesDaBase} [opcoes]
 * @returns {{ baseCalculo: import('../numerico/index.js').Decimal }}
 */
export function calcularBaseNfseDaEntrada(bruto: object, opcoes?: OpcoesDaBase): {
    baseCalculo: import("../numerico/index.js").Decimal;
};
/**
 * Base de cálculo unificada de NFS-e.
 * @param {object} bruto
 * @param {OpcoesDaBase} [opcoes]
 * @returns {ReturnType<typeof calcularBaseUnificadaNfse>}
 */
export function calcularBaseUnificadaNfseDaEntrada(bruto: object, opcoes?: OpcoesDaBase): ReturnType<typeof calcularBaseUnificadaNfse>;
export { MODELOS_DAS_BASES } from "./estrutura.js";
export { calcularBasesDosComponentes } from "./unificada.js";
/**
 * Opções comuns às bases de cálculo.
 */
export type OpcoesDaBase = {
    /**
     * valida a estrutura da entrada antes do cálculo; padrão verdadeiro
     */
    validar?: boolean;
    /**
     * textos das violações; padrão português do Brasil
     */
    mensagens?: Record<string, string>;
};
import { calcularBaseUnificadaNfse } from './unificada-nfse.js';
import { calcularBaseCbsIbsMercadorias } from './mercadorias.js';
import { calcularBaseImpostoSeletivoMercadorias } from './mercadorias.js';
import { calcularBaseNfse } from './mercadorias.js';
export { calcularBaseCbsIbsMercadorias, calcularBaseImpostoSeletivoMercadorias, calcularBaseNfse, calcularBaseUnificadaNfse };
export { BASES, CAMPOS_DOS_COMPONENTES, ELEMENTOS_DA_BASE, NATUREZAS, OPERACOES } from "./elementos.js";
export { lerJsonDaBase, lerNatureza } from "./entrada.js";
export { OPCOES_SIMPLES_NACIONAL, REGIMES_DE_APURACAO, SITUACOES, TIPOS_DE_AJUSTE } from "./unificada-nfse.js";
