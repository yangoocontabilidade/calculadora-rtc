/**
 * Converte o texto em uma árvore imutável. Gramática:
 *   soma  = termo { ("+" | "-") termo }
 *   termo = fator { ("*" | "/") fator }
 *   fator = número | nome | "(" soma ")"
 * Negação unária, comparações, funções e outros operadores não fazem parte da gramática.
 */
export function analisar(texto: any): any;
/** Nomes de variáveis citados na árvore, sem repetição. */
export function coletarVariaveis(arvore: any, nomes?: Set<any>): Set<any>;
export class ErroExpressao extends Error {
    constructor(mensagem: any, texto: any, posicao: any);
    texto: any;
    posicao: any;
}
