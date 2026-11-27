/**
 * Analisa o texto de uma expressão. Se `vocabulario` for informado, nomes fora dele são rejeitados.
 * @param {string} texto
 * @param {{ vocabulario?: ReadonlySet<string> }} [opcoes]
 */
export function compilarExpressao(texto: string, { vocabulario }?: {
    vocabulario?: ReadonlySet<string>;
}): Expressao;
export class ErroAvaliacao extends Error {
    constructor(mensagem: any);
}
/** Expressão aritmética já analisada, pronta para avaliar com diferentes valores de variáveis. */
export class Expressao {
    constructor(texto: any, arvore: any);
    texto: any;
    variaveis: readonly any[];
    /**
     * Avalia a expressão. O resultado tem escala 8, exceto quando o texto é apenas o nome de
     * uma variável: nesse caso o valor dela é devolvido sem arredondar.
     * @param {Map<string, Decimal | string> | Record<string, Decimal | string>} variaveis
     * @returns {Decimal}
     */
    avaliar(variaveis: Map<string, Decimal | string> | Record<string, Decimal | string>): Decimal;
    #private;
}
import { Decimal } from '../numerico/index.js';
