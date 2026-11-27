/**
 * @param {number} codigo
 * @returns {Tributo}
 */
export function tributoPorCodigo(codigo: number): Tributo;
/**
 * @typedef {object} Tributo
 * @property {number} codigo identificador do tributo nas tabelas de dados
 * @property {string} nome
 * @property {string} sigla nome do enumerado do original, usado em mensagens de erro
 */
/** Tributos calculados pelo motor, com o código usado nas consultas aos dados. */
export const TRIBUTOS: Readonly<{
    IS: Readonly<{
        codigo: 1;
        nome: "Imposto Seletivo";
        sigla: "IS";
    }>;
    CBS: Readonly<{
        codigo: 2;
        nome: "CBS";
        sigla: "CBS";
    }>;
    IBS_ESTADUAL: Readonly<{
        codigo: 3;
        nome: "IBS Estadual";
        sigla: "IBS_ESTADUAL";
    }>;
    IBS_MUNICIPAL: Readonly<{
        codigo: 4;
        nome: "IBS Municipal";
        sigla: "IBS_MUNICIPAL";
    }>;
}>;
export type Tributo = {
    /**
     * identificador do tributo nas tabelas de dados
     */
    codigo: number;
    nome: string;
    /**
     * nome do enumerado do original, usado em mensagens de erro
     */
    sigla: string;
};
