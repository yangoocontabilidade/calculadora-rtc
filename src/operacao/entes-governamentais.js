import { ErroLeituraEntrada } from './erro-leitura.js';

/**
 * Tipos de ente governamental pelo código, com o ente equivalente para o rateio da compra
 * governamental: o Distrito Federal equivale ao Estado; consórcio público e Comitê Gestor do IBS
 * equivalem ao Município.
 */
export const ENTES_GOVERNAMENTAIS = Object.freeze({
  1: Object.freeze({ codigo: 1, descricao: 'União', equivalente: 'UNIAO' }),
  2: Object.freeze({ codigo: 2, descricao: 'Estado', equivalente: 'ESTADO' }),
  3: Object.freeze({ codigo: 3, descricao: 'Distrito Federal', equivalente: 'ESTADO' }),
  4: Object.freeze({ codigo: 4, descricao: 'Município', equivalente: 'MUNICIPIO' }),
  5: Object.freeze({ codigo: 5, descricao: 'Consórcio Público', equivalente: 'MUNICIPIO' }),
  6: Object.freeze({ codigo: 6, descricao: 'Comitê Gestor do IBS', equivalente: 'MUNICIPIO' }),
});

/** Tipos de operação com ente governamental pelo código. */
export const OPERACOES_GOVERNAMENTAIS = Object.freeze({
  1: 'Fornecimento com pagamento posterior',
  2: 'Recebimento do pagamento com fornecimento já realizado',
  3: 'Fornecimento com pagamento já realizado',
  4: 'Recebimento do pagamento com fornecimento posterior',
  5: 'Fornecimento e recebimento do pagamento concomitantes',
});

/** @param {number | null} codigo */
export function codigoDoEnte(codigo) {
  if (codigo === null) return null;
  if (!Object.hasOwn(ENTES_GOVERNAMENTAIS, codigo)) {
    throw new ErroLeituraEntrada('Tipo de ente governamental não mapeado');
  }
  return codigo;
}

/** @param {number | null} codigo */
export function codigoDaOperacaoGovernamental(codigo) {
  if (codigo === null) return null;
  if (!Object.hasOwn(OPERACOES_GOVERNAMENTAIS, codigo)) {
    throw new ErroLeituraEntrada('Tipo de operação com ente governamental não mapeado');
  }
  return codigo;
}

/** Ente equivalente ('UNIAO', 'ESTADO' ou 'MUNICIPIO') do código informado. */
export const enteEquivalente = (codigo) => ENTES_GOVERNAMENTAIS[codigo].equivalente;
