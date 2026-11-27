/** Erro de leitura da entrada, equivalente ao corpo de requisição ilegível do original. */
export class ErroLeituraEntrada extends Error {
    constructor(mensagem: any);
}
/**
 * Violações de estrutura da entrada no modo normal, equivalentes à falha de validação dos
 * argumentos do original.
 */
export class ErroEstruturaEntrada extends Error {
    /** @param {{ anotacao: string, campo: string, mensagem: string, valorRejeitado?: unknown }[]} violacoes */
    constructor(violacoes: {
        anotacao: string;
        campo: string;
        mensagem: string;
        valorRejeitado?: unknown;
    }[]);
    violacoes: readonly {
        anotacao: string;
        campo: string;
        mensagem: string;
        valorRejeitado?: unknown;
    }[];
}
/** Parâmetro obrigatório da requisição não informado (ou vazio). */
export class ErroParametroAusente extends Error {
    /** @param {string} parametro */
    constructor(parametro: string);
    parametro: string;
}
/** Parâmetro da requisição que não pode ser convertido para o tipo esperado. */
export class ErroParametroInvalido extends Error {
    /**
     * @param {string} propriedade
     * @param {unknown} valor
     */
    constructor(propriedade: string, valor: unknown);
    propriedade: string;
    valor: unknown;
}
