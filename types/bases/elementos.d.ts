/**
 * O elemento compõe a base no ano, na natureza da operação e no tipo de documento informados.
 *
 * @param {object} item elemento da base
 * @param {number} ano
 * @param {string | null} natureza
 * @param {string} tipoDocumento
 */
export function compoeBase(item: object, ano: number, natureza: string | null, tipoDocumento: string): any;
/**
 * Motivo pelo qual o componente não compõe as bases. Com mais de uma condição falhando, vale a
 * primeira na ordem vigência, natureza, modelo.
 */
export function motivoDeNaoComposicao(item: any, ano: any, natureza: any, tipoDocumento: any): string;
/** Bases que um componente pode compor: regime geral (CBS e IBS), Imposto Seletivo e Simples Nacional. */
export const BASES: Readonly<{
    RG: "RG";
    IS: "IS";
    SN: "SN";
}>;
export const OPERACOES: Readonly<{
    SOMA: "SOMA";
    SUBTRAI: "SUBTRAI";
}>;
export const NATUREZAS: Readonly<{
    BEM: "BEM";
    SERVICO: "SERVICO";
}>;
/** Componentes da base, na ordem de declaração do original, com vigência, natureza e modelos aceitos. */
export const ELEMENTOS_DA_BASE: readonly Readonly<{
    campo: any;
    operacao: any;
    bases: Set<any>;
    natureza: any;
    anoInicio: any;
    anoFim: any;
    tiposDocumento: Set<any>;
}>[];
export const CAMPOS_DOS_COMPONENTES: readonly any[];
