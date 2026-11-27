/**
 * Converte o pedágio recebido para o modelo do motor. A data e hora segue o mesmo formato do
 * cálculo da operação.
 * @param {Record<string, any>} bruto
 */
export function converterPedagio(bruto: Record<string, any>): {
    dataHoraEmissao: string;
    codigoMunicipioOrigem: number;
    ufMunicipioOrigem: string;
    cst: string;
    cClassTrib: string;
    baseCalculo: Decimal;
    trechos: any;
};
/** Regras de estrutura do pedágio, na ordem de declaração do modelo de entrada do original. */
export const MODELOS_DO_PEDAGIO: Readonly<{
    PedagioInput: ({
        campo: string;
        regras: {
            anotacao: string;
        }[];
        lista?: undefined;
    } | {
        campo: string;
        regras: {
            anotacao: string;
        }[];
        lista: string;
    })[];
    TrechoPedagioInput: {
        campo: string;
        regras: {
            anotacao: string;
        }[];
    }[];
}>;
import { Decimal } from '../numerico/index.js';
