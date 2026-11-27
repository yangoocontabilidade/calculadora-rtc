/** Bases que um componente pode compor: regime geral (CBS e IBS), Imposto Seletivo e Simples Nacional. */
export const BASES = Object.freeze({ RG: 'RG', IS: 'IS', SN: 'SN' });
export const OPERACOES = Object.freeze({ SOMA: 'SOMA', SUBTRAI: 'SUBTRAI' });
export const NATUREZAS = Object.freeze({ BEM: 'BEM', SERVICO: 'SERVICO' });

const { RG, IS, SN } = BASES;
const { SOMA, SUBTRAI } = OPERACOES;

const elemento = (campo, operacao, bases, natureza, anoInicio, anoFim, tiposDocumento) =>
  Object.freeze({ campo, operacao, bases: new Set(bases), natureza, anoInicio, anoFim, tiposDocumento: new Set(tiposDocumento) });

/** Componentes da base, na ordem de declaração do original, com vigência, natureza e modelos aceitos. */
export const ELEMENTOS_DA_BASE = Object.freeze([
  elemento('vProd', SOMA, [RG, IS, SN], null, 2026, 2033, [55, 65]),
  elemento('vFrete', SOMA, [RG, IS, SN], null, 2026, 2033, [55, 65]),
  elemento('vSeg', SOMA, [RG, IS, SN], null, 2026, 2033, [55, 65]),
  elemento('vOutro', SOMA, [RG, IS, SN], null, 2026, 2033, [55, 65]),
  elemento('vII', SOMA, [RG, IS], NATUREZAS.BEM, 2026, 2033, [55]),
  elemento('vIS', SOMA, [RG, SN], null, 2027, 2033, [55, 65]),
  elemento('vDesc', SUBTRAI, [RG, IS, SN], null, 2026, 2033, [55, 65]),
  elemento('vPIS', SUBTRAI, [RG, IS], null, 2026, 2026, [55, 65]),
  elemento('vCOFINS', SUBTRAI, [RG, IS], null, 2026, 2026, [55, 65]),
  elemento('vICMS', SUBTRAI, [RG, IS], NATUREZAS.BEM, 2026, 2032, [55, 65]),
  elemento('vICMSUFDest', SUBTRAI, [RG, IS], NATUREZAS.BEM, 2026, 2032, [55]),
  elemento('vFCP', SUBTRAI, [RG, IS], NATUREZAS.BEM, 2026, 2032, [55, 65]),
  elemento('vFCPUFDest', SUBTRAI, [RG, IS], NATUREZAS.BEM, 2026, 2032, [55]),
  elemento('vICMSMono', SUBTRAI, [RG, IS], NATUREZAS.BEM, 2026, 2032, [55, 65]),
  elemento('vISSQN', SUBTRAI, [RG, IS], NATUREZAS.SERVICO, 2026, 2032, [55, 65]),
]);

export const CAMPOS_DOS_COMPONENTES = Object.freeze(ELEMENTOS_DA_BASE.map(({ campo }) => campo));

const anoValido = (item, ano) => ano >= item.anoInicio && ano <= item.anoFim;
const naturezaValida = (item, natureza) => item.natureza === null || (natureza !== null && item.natureza === natureza);

/**
 * O elemento compõe a base no ano, na natureza da operação e no tipo de documento informados.
 *
 * @param {object} item elemento da base
 * @param {number} ano
 * @param {string | null} natureza
 * @param {string} tipoDocumento
 */
export function compoeBase(item, ano, natureza, tipoDocumento) {
  return anoValido(item, ano) && naturezaValida(item, natureza) && item.tiposDocumento.has(tipoDocumento);
}

/**
 * Motivo pelo qual o componente não compõe as bases. Com mais de uma condição falhando, vale a
 * primeira na ordem vigência, natureza, modelo.
 */
export function motivoDeNaoComposicao(item, ano, natureza, tipoDocumento) {
  if (!anoValido(item, ano)) {
    return `Campo ${item.campo} não compõe as bases para o ano ${ano} (vigência ${item.anoInicio}–${item.anoFim}) e foi ignorado no cálculo`;
  }
  if (!naturezaValida(item, natureza)) {
    return `Campo ${item.campo} não compõe as bases para a natureza ${natureza} (aplicável apenas a ${item.natureza}) e foi ignorado no cálculo`;
  }
  if (!item.tiposDocumento.has(tipoDocumento)) {
    return `Campo ${item.campo} não compõe as bases para o documento modelo ${tipoDocumento} e foi ignorado no cálculo`;
  }
  return null;
}
