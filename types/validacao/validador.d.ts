/**
 * Valida um objeto contra um modelo. A ordem das violações é a de declaração dos campos e das
 * regras; o original não define ordem.
 *
 * @param {Record<string, CampoDoModelo[]>} modelos
 * @param {string} nomeDoModelo
 * @param {object} objeto
 * @param {{ mensagens?: Record<string, string> }} [opcoes] tabela de textos; o padrão é português do Brasil
 * @returns {Violacao[]}
 */
export function validarPorModelo(modelos: Record<string, CampoDoModelo[]>, nomeDoModelo: string, objeto: object, { mensagens }?: {
    mensagens?: Record<string, string>;
}): Violacao[];
/** Texto do valor rejeitado como o original o escreve no detalhe. */
export function textoDoValorRejeitado(valor: any): any;
/** Atalhos para declarar as regras dos modelos. */
export const REGRAS: Readonly<{
    notNull: {
        anotacao: string;
    };
    notEmpty: {
        anotacao: string;
    };
    notBlank: {
        anotacao: string;
    };
    positive: {
        anotacao: string;
    };
    positiveOrZero: {
        anotacao: string;
    };
    min: (value: any) => {
        anotacao: string;
        value: any;
    };
    max: (value: any) => {
        anotacao: string;
        value: any;
    };
    size: (minimo: any, maximo: any) => {
        anotacao: string;
        min: any;
        max: any;
    };
    digits: (integer: any, fraction: any) => {
        anotacao: string;
        integer: any;
        fraction: any;
    };
    decimalMax: (value: any) => {
        anotacao: string;
        value: any;
        inclusive: boolean;
    };
    decimalMin: (value: any) => {
        anotacao: string;
        value: any;
        inclusive: boolean;
    };
    pattern: (regexp: any, mensagem: any) => {
        mensagem?: any;
        anotacao: string;
        regexp: any;
    };
}>;
/**
 * Violação de uma regra de estrutura, como o provedor de validação do original a relata.
 */
export type Violacao = {
    /**
     * nome da regra violada (por exemplo `NotNull`)
     */
    anotacao: string;
    /**
     * caminho da propriedade (por exemplo `itens[0].cst`)
     */
    campo: string;
    mensagem: string;
    valorRejeitado?: unknown;
};
/**
 * Campo de um modelo: as regras, na ordem de declaração, e, quando for o caso, o modelo validado
 * em cascata (`tipo`) ou o modelo de cada elemento de uma lista (`lista`).
 */
export type CampoDoModelo = {
    campo: string;
    regras: object[];
    tipo?: string;
    lista?: string;
};
