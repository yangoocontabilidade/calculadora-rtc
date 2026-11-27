/**
 * Totais da operação (grupo total do resultado), com somas exatas.
 * @param {{ tribCalc: object | null }[]} objetos
 */
export function totalizarOperacao(objetos: {
    tribCalc: object | null;
}[]): {
    tribCalc: {
        ISTot: {
            [k: string]: Decimal;
        };
        IBSCBSTot: {
            vBCIBSCBS: Decimal;
            gIBS: {
                gIBSUF: any;
                gIBSMun: any;
                vIBS: any;
                vCredPres: Decimal;
                vCredPresCondSus: Decimal;
            };
            gCBS: any;
            gMono: any;
            gEstornoCred: {
                [k: string]: Decimal;
            };
        };
    };
};
import { Decimal } from '../numerico/index.js';
