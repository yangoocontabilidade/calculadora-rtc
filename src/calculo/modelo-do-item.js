import { Decimal } from '../numerico/index.js';
import { TRIBUTOS } from './tributos.js';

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
export function valorImpostoSeletivoInformado(impostoSeletivo) {
  return impostoSeletivo.impostoInformado ?? Decimal.ZERO;
}

/**
 * Alíquota nominal do item para o tributo, em percentagem, ou nulo se não foi informada.
 * @param {import('./tributos.js').Tributo} tributo
 * @param {ItemNormalizado} item
 * @returns {Decimal | null}
 */
export function obterAliquotaNominal(tributo, item) {
  const nominais = item.aliquotasNominais;
  if (nominais === null || nominais === undefined) return null;
  switch (tributo) {
    case TRIBUTOS.CBS:
      return nominais.cbs ?? null;
    case TRIBUTOS.IBS_ESTADUAL:
      return nominais.ibsEstadual ?? null;
    case TRIBUTOS.IBS_MUNICIPAL:
      return nominais.ibsMunicipal ?? null;
    default:
      return null;
  }
}
