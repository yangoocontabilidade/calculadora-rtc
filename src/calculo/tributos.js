/**
 * @typedef {object} Tributo
 * @property {number} codigo identificador do tributo nas tabelas de dados
 * @property {string} nome
 * @property {string} sigla nome do enumerado do original, usado em mensagens de erro
 */

/** Tributos calculados pelo motor, com o código usado nas consultas aos dados. */
export const TRIBUTOS = Object.freeze({
  IS: Object.freeze({ codigo: 1, nome: 'Imposto Seletivo', sigla: 'IS' }),
  CBS: Object.freeze({ codigo: 2, nome: 'CBS', sigla: 'CBS' }),
  IBS_ESTADUAL: Object.freeze({ codigo: 3, nome: 'IBS Estadual', sigla: 'IBS_ESTADUAL' }),
  IBS_MUNICIPAL: Object.freeze({ codigo: 4, nome: 'IBS Municipal', sigla: 'IBS_MUNICIPAL' }),
});

/**
 * @param {number} codigo
 * @returns {Tributo}
 */
export function tributoPorCodigo(codigo) {
  const tributo = Object.values(TRIBUTOS).find((candidato) => candidato.codigo === codigo);
  if (tributo === undefined) throw new RangeError('Tributo não mapeado');
  return tributo;
}
