/**
 * Grupo gTribCompraGov, com os nomes de campo do original.
 * @typedef {object} TributacaoCompraGovernamental
 * @property {Decimal} pAliqIBSUF
 * @property {Decimal} vTribIBSUF
 * @property {Decimal} pAliqIBSMun
 * @property {Decimal} vTribIBSMun
 * @property {Decimal} pAliqCBS
 * @property {Decimal} vTribCBS
 */
/** @returns {TributacaoCompraGovernamental} */
export function criarTributacaoCompraGovernamental(valores?: {}): TributacaoCompraGovernamental;
/** Zera o grupo no lugar, como na suspensão com compra governamental. */
export function zerarValores(grupo: any): void;
/**
 * Une os grupos de compra governamental de cada tributo em um só; o tributo não calculado entra
 * com alíquota e valor zero. A calculadora oficial interrompe o cálculo quando só parte dos
 * tributos calculou a compra governamental.
 *
 * @param {object | null} cbs
 * @param {object | null} ibsEstadual
 * @param {object | null} ibsMunicipal
 * @returns {TributacaoCompraGovernamental | null}
 */
export function consolidarCompraGovernamental(cbs: object | null, ibsEstadual: object | null, ibsMunicipal: object | null): TributacaoCompraGovernamental | null;
/**
 * Valores efetivos da compra governamental, com o rateio entre os entes. Antes de 2027 cada ente
 * fica com os próprios valores e o próprio grupo é devolvido. A partir de 2027 a União fica com
 * tudo; Estado e Município ficam com o IBS do outro ente e com a parte transferida da CBS. As
 * multiplicações e somas do rateio são exatas, sem arredondamento.
 *
 * @param {TributacaoCompraGovernamental} grupo
 * @param {number | null} tpEnteGov
 * @param {Decimal | null} pTransferenciaCBS percentual em percentagem
 * @param {string | null} data yyyy-MM-dd
 * @returns {TributacaoCompraGovernamental | null}
 */
export function valoresEfetivos(grupo: TributacaoCompraGovernamental, tpEnteGov: number | null, pTransferenciaCBS: Decimal | null, data: string | null): TributacaoCompraGovernamental | null;
/**
 * Grupo gTribCompraGov, com os nomes de campo do original.
 */
export type TributacaoCompraGovernamental = {
    pAliqIBSUF: Decimal;
    vTribIBSUF: Decimal;
    pAliqIBSMun: Decimal;
    vTribIBSMun: Decimal;
    pAliqCBS: Decimal;
    vTribCBS: Decimal;
};
import { Decimal } from '../numerico/index.js';
