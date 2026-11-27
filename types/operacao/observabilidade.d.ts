/**
 * Calcula a operação no modo de observabilidade: cada item é calculado de forma independente e
 * relata no máximo um erro de domínio; os totais consideram só os itens calculados ou simulados.
 *
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {import('./calculadora.js').OpcoesDoCalculo & { baseUrl?: string, validador?: ValidadorDeEstrutura }} opcoes
 * @returns {{ oper: object | null, objetos: object[], total: object | null }}
 * @throws {ErrosDoCalculo} erros de estrutura globais ou erro de operação
 */
export function calcularTributosComObservabilidade(entrada: import("./entrada.js").OperacaoDeEntrada, opcoes: import("./calculadora.js").OpcoesDoCalculo & {
    baseUrl?: string;
    validador?: ValidadorDeEstrutura;
}): {
    oper: object | null;
    objetos: object[];
    total: object | null;
};
/** Erros que interrompem a operação no modo de observabilidade, antes ou no lugar dos itens. */
export class ErrosDoCalculo extends Error {
    /** @param {{ type: string, title: string, code: string, pointer: string, detail: string }[]} erros */
    constructor(erros: {
        type: string;
        title: string;
        code: string;
        pointer: string;
        detail: string;
    }[]);
    erros: readonly {
        type: string;
        title: string;
        code: string;
        pointer: string;
        detail: string;
    }[];
}
/**
 * Violação de validação de estrutura, como o validador de campos a relata.
 */
export type Violacao = {
    /**
     * nome da regra violada (por exemplo `NotNull`)
     */
    anotacao: string;
    /**
     * caminho da propriedade (por exemplo `itens[0].cst` ou `cst`)
     */
    campo: string;
    mensagem: string;
    valorRejeitado?: unknown;
};
/**
 * Validador de estrutura. Ausente, usa-se o equivalente às anotações do original; nulo desliga.
 */
export type ValidadorDeEstrutura = {
    validarOperacao?: (operacao: object) => Violacao[];
    validarItem?: (item: object, indice: number) => Violacao[];
};
