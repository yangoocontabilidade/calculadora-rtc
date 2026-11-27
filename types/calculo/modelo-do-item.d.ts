/**
 * Item da operação já normalizado: valores numéricos são `Decimal`, a quantidade e a unidade já
 * receberam seus valores padrão e a base de cálculo já foi validada ou derivada.
 *
 * @typedef {object} ItemNormalizado
 * @property {string | null} [ncm]
 * @property {string | null} [nbs]
 * @property {string} cst
 * @property {string} cClassTrib
 * @property {Decimal | null} baseCalculo
 * @property {Decimal | null} quantidade
 * @property {string | null} unidade
 * @property {ImpostoSeletivoDoItem | null} [impostoSeletivo]
 * @property {{ cst: string, cClassTrib: string } | null} [tributacaoRegular]
 * @property {AliquotasNominais | null} [aliquotasNominais]
 */
/**
 * @typedef {object} ImpostoSeletivoDoItem
 * @property {string} cst
 * @property {string} cClassTrib
 * @property {Decimal | null} baseCalculo
 * @property {Decimal | null} quantidade
 * @property {string | null} unidade
 * @property {Decimal | null} impostoInformado
 */
/**
 * Alíquotas nominais informadas, em percentagem.
 * @typedef {object} AliquotasNominais
 * @property {Decimal | null} [cbs]
 * @property {Decimal | null} [ibsEstadual]
 * @property {Decimal | null} [ibsMunicipal]
 */
/** Imposto informado no grupo do Imposto Seletivo; ausente vale zero. */
export function valorImpostoSeletivoInformado(impostoSeletivo: any): any;
/**
 * Alíquota nominal do item para o tributo, em percentagem, ou nulo se não foi informada.
 * @param {import('./tributos.js').Tributo} tributo
 * @param {ItemNormalizado} item
 * @returns {Decimal | null}
 */
export function obterAliquotaNominal(tributo: import("./tributos.js").Tributo, item: ItemNormalizado): Decimal | null;
/**
 * Item da operação já normalizado: valores numéricos são `Decimal`, a quantidade e a unidade já
 * receberam seus valores padrão e a base de cálculo já foi validada ou derivada.
 */
export type ItemNormalizado = {
    ncm?: string | null;
    nbs?: string | null;
    cst: string;
    cClassTrib: string;
    baseCalculo: Decimal | null;
    quantidade: Decimal | null;
    unidade: string | null;
    impostoSeletivo?: ImpostoSeletivoDoItem | null;
    tributacaoRegular?: {
        cst: string;
        cClassTrib: string;
    } | null;
    aliquotasNominais?: AliquotasNominais | null;
};
export type ImpostoSeletivoDoItem = {
    cst: string;
    cClassTrib: string;
    baseCalculo: Decimal | null;
    quantidade: Decimal | null;
    unidade: string | null;
    impostoInformado: Decimal | null;
};
/**
 * Alíquotas nominais informadas, em percentagem.
 */
export type AliquotasNominais = {
    cbs?: Decimal | null;
    ibsEstadual?: Decimal | null;
    ibsMunicipal?: Decimal | null;
};
import { Decimal } from '../numerico/index.js';
