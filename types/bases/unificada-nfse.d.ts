/**
 * Base de cálculo unificada de NFS-e (experimental no original). Os problemas de negócio não
 * interrompem o cálculo: vão para a lista de erros da resposta, ao lado dos avisos.
 *
 * @param {object} entrada campos já convertidos: `opSimpNac` e `regApIBSCBSSN` pelo nome, `situacao`
 *   pelo nome do JSON, valores como `Decimal`
 * @returns {{ baseRG: Decimal | null, baseSN: Decimal | null, avisos: string[], erros: { codigo: string, mensagem: string }[] }}
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException quando a locação não traz o grupo `locacao`
 */
export function calcularBaseUnificadaNfse(entrada: object): {
    baseRG: Decimal | null;
    baseSN: Decimal | null;
    avisos: string[];
    erros: {
        codigo: string;
        mensagem: string;
    }[];
};
/** Opção pelo Simples Nacional, pelo código. */
export const OPCOES_SIMPLES_NACIONAL: Readonly<{
    1: "NAO_OPTANTE";
    2: "MEI";
    3: "OPTANTE_ME_EPP";
    4: "OPTANTE_PENDENTE";
}>;
/** Regime de apuração de IBS e CBS no Simples Nacional, pelo código. */
export const REGIMES_DE_APURACAO: Readonly<{
    1: "IBS_CBS_PELO_SN";
    2: "CBS_PELO_SN_IBS_REGULAR";
    3: "AMBOS_REGULARES";
}>;
/** Situação da operação, pelo nome usado no JSON. */
export const SITUACOES: Readonly<{
    COMUM: "comum";
    SALAO_PARCEIRO: "salaoParceiro";
    LOCACAO: "locacao9903";
}>;
/** Tipos de ajuste conhecidos: se repercutem em IBS/CBS, no Simples Nacional e se exigem descrição. */
export const TIPOS_DE_AJUSTE: Readonly<{
    101: {
        ibsCbs: boolean;
        simplesNacional: boolean;
        descricao: boolean;
    };
    102: {
        ibsCbs: boolean;
        simplesNacional: boolean;
        descricao: boolean;
    };
    103: {
        ibsCbs: boolean;
        simplesNacional: boolean;
        descricao: boolean;
    };
    104: {
        ibsCbs: boolean;
        simplesNacional: boolean;
        descricao: boolean;
    };
    105: {
        ibsCbs: boolean;
        simplesNacional: boolean;
        descricao: boolean;
    };
    199: {
        ibsCbs: boolean;
        simplesNacional: boolean;
        descricao: boolean;
    };
    9: {
        ibsCbs: boolean;
        simplesNacional: boolean;
        descricao: boolean;
    };
}>;
import { Decimal } from '../numerico/index.js';
