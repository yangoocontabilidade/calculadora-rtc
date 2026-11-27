import { converterOperacao } from '../../../src/operacao/index.js';

/** Item de referência: CST 000, cClassTrib 000001, NCM 24021000 e base 200. */
export const ITEM_PADRAO = Object.freeze({ numero: 1, ncm: '24021000', cst: '000', cClassTrib: '000001', baseCalculo: '200' });

export const NOMINAIS_2027 = Object.freeze({ cbs: '8.4', ibsEstadual: '0.05', ibsMunicipal: '0.05' });

/**
 * Operação de Porto Alegre (RS) em 2026 com os itens informados; os decimais vão como texto.
 * @param {object[]} itens
 * @param {object} [operacao] campos da operação que substituem os padrões
 */
export function montarOperacao(itens = [ITEM_PADRAO], operacao = {}) {
  return converterOperacao({
    id: 'teste',
    versao: '1',
    dhFatoGerador: '2026-01-01T09:50:05-03:00',
    municipio: 4314902,
    uf: 'RS',
    ...operacao,
    itens,
  });
}

/** Operação de um item com campos que substituem os do item de referência. */
export const operacaoComItem = (campos = {}, operacao = {}) => montarOperacao([{ ...ITEM_PADRAO, ...campos }], operacao);

/** Captura o erro lançado pela função, ou falha se nada foi lançado. */
export function capturarErro(funcao) {
  try {
    funcao();
  } catch (erro) {
    return erro;
  }
  throw new Error('nenhum erro foi lançado');
}
