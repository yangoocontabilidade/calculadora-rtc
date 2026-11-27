/**
 * Parâmetros da monofasia do item, por tributo, e a descrição das alíquotas aplicadas.
 *
 * A CBS usa a alíquota ad rem informada ou a cadastrada para o combustível. O IBS é um só para
 * o País e fica, por inteiro, na posição do IBS estadual: em 2027 e 2028 incide sobre o valor da
 * operação, nas etapas em que a CBS é cobrada; a partir de 2029, pela alíquota ad rem informada.
 *
 * @param {object} contexto
 * @param {object} contexto.item item com as alíquotas nominais já completadas
 * @param {string} contexto.data
 * @param {object} contexto.tratamento tratamento tributário com as expressões
 * @param {object | null} contexto.aliquotasAplicadas alíquotas gerais aplicadas ao item
 * @param {object} contexto.dados repositório
 */
export function prepararMonofasia({ item, data, tratamento, aliquotasAplicadas, dados }: {
    item: object;
    data: string;
    tratamento: object;
    aliquotasAplicadas: object | null;
    dados: object;
}): {
    parametros: {
        cbs: {
            aliquotaAdRemPrincipal: any;
            aliquotaAdRemSecundaria: any;
            percentualBiocombustivel: Decimal;
            variacaoPontoPercentual: any;
            percentualDiferimento: Decimal;
            adValorem: any;
        };
        ibsEstadual: {
            aliquotaAdRemPrincipal: any;
            aliquotaAdRemSecundaria: any;
            percentualBiocombustivel: Decimal;
            variacaoPontoPercentual: any;
            percentualDiferimento: Decimal;
            adValorem: any;
        };
        ibsMunicipal: {
            aliquotaAdRemPrincipal: any;
            aliquotaAdRemSecundaria: any;
            percentualBiocombustivel: Decimal;
            variacaoPontoPercentual: any;
            percentualDiferimento: Decimal;
            adValorem: any;
        };
    };
    aplicadas: {
        combustivel: any;
        descricao: any;
        unidade: any;
        ressalva: any;
        biocombustivel: any;
        percentualBiocombustivel: any;
        cbs: {
            adRem: any;
            adRemBiocombustivel: any;
            adValorem: any;
            situacao: any;
            fundamentacao: any;
            fonte: any;
        };
        ibs: {
            adRem: any;
            adRemBiocombustivel: any;
            adValorem: any;
            situacao: any;
            fundamentacao: any;
            fonte: any;
        };
    };
};
/** Descrição da monofasia aplicada em formato JSON, com os decimais em texto. */
export function monofasiaParaJson(aplicadas: any): any;
import { Decimal } from '../numerico/index.js';
