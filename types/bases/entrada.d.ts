export function converterNfse(bruto: any): {
    anoFatoGerador: number;
};
/**
 * Natureza da operação aceitando qualquer caixa e acentos comuns; texto não reconhecido vira
 * nulo, e a falta é apontada pela validação de estrutura.
 */
export function lerNatureza(valor: any): "BEM" | "SERVICO";
/**
 * Os componentes vêm no mesmo nível dos demais campos do JSON; no modelo do original eles formam
 * um grupo próprio, e é por esse grupo que a validação os nomeia (`componentes.vProd`).
 */
export function converterBaseUnificada(bruto: any): {
    anoFatoGerador: number;
    tipoDocumento: number;
    natureza: string;
    componentes: any;
};
export function converterBaseUnificadaNfse(bruto: any): {
    anoFatoGerador: number;
    opSimpNac: any;
    situacao: string;
    vServ: Decimal;
    vDescIncond: Decimal;
    vISSQN: Decimal;
    vPIS: Decimal;
    vCOFINS: Decimal;
    regApIBSCBSSN: any;
    documentos: any;
    locacao: {
        pCopropriedade: Decimal;
        vTotOper: Decimal;
        vDescIncondTot: Decimal;
        somaAjustesLocImoveis: Decimal;
    };
};
/** Lê o texto JSON de uma entrada de base de cálculo mantendo a escala de cada número. */
export function lerJsonDaBase(textoJson: any): any;
export const CAMPOS_IS_MERCADORIAS: readonly string[];
export const CAMPOS_CBS_IBS_MERCADORIAS: readonly string[];
export const CAMPOS_NFSE: readonly string[];
export function converterIsMercadorias(bruto: any): {
    anoFatoGerador: number;
};
export function converterCbsIbsMercadorias(bruto: any): {
    anoFatoGerador: number;
};
import { Decimal } from '../numerico/index.js';
