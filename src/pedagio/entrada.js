import { Decimal } from '../numerico/index.js';
import { ErroLeituraEntrada } from '../erros/index.js';
import { lerDataHora } from '../operacao/entrada.js';
import { REGRAS } from '../validacao/index.js';

const ausente = (valor) => valor === null || valor === undefined;

function decimal(valor, campo) {
  if (ausente(valor)) return null;
  try {
    return Decimal.de(valor);
  } catch {
    throw new ErroLeituraEntrada(`Valor decimal inválido no campo ${campo}: ${valor}`);
  }
}

function inteiro(valor, campo) {
  if (ausente(valor)) return null;
  if (valor instanceof Decimal) return Number(valor.paraInteiro());
  if (typeof valor === 'number' && Number.isFinite(valor)) return Math.trunc(valor);
  if (typeof valor === 'string' && /^[+-]?[0-9]+$/.test(valor.trim())) return Number(valor.trim());
  throw new ErroLeituraEntrada(`Valor inteiro inválido no campo ${campo}: ${valor}`);
}

const texto = (valor) => (ausente(valor) ? null : String(valor));

function converterTrecho(bruto) {
  if (ausente(bruto)) return null;
  return {
    numero: inteiro(bruto.numero, 'numero'),
    municipio: inteiro(bruto.municipio, 'municipio'),
    uf: texto(bruto.uf),
    extensao: decimal(bruto.extensao, 'extensao'),
  };
}

/**
 * Converte o pedágio recebido para o modelo do motor. A data e hora segue o mesmo formato do
 * cálculo da operação.
 * @param {Record<string, any>} bruto
 */
export function converterPedagio(bruto) {
  if (bruto === null || typeof bruto !== 'object' || Array.isArray(bruto)) {
    throw new ErroLeituraEntrada('O corpo da requisição deve ser um objeto JSON');
  }
  if (!ausente(bruto.trechos) && !Array.isArray(bruto.trechos)) throw new ErroLeituraEntrada('Campo trechos deve ser uma lista');
  return {
    dataHoraEmissao: lerDataHora(bruto.dataHoraEmissao, 'dataHoraEmissao'),
    codigoMunicipioOrigem: inteiro(bruto.codigoMunicipioOrigem, 'codigoMunicipioOrigem'),
    ufMunicipioOrigem: texto(bruto.ufMunicipioOrigem),
    cst: texto(bruto.cst),
    cClassTrib: texto(bruto.cClassTrib),
    baseCalculo: decimal(bruto.baseCalculo, 'baseCalculo'),
    trechos: ausente(bruto.trechos) ? null : bruto.trechos.map((trecho) => {
      if (ausente(trecho)) throw new ErroLeituraEntrada('Campo trechos não pode conter trecho nulo');
      return converterTrecho(trecho);
    }),
  };
}

const { notNull, notEmpty, positive, positiveOrZero, min, max, size, digits } = REGRAS;

/** Regras de estrutura do pedágio, na ordem de declaração do modelo de entrada do original. */
export const MODELOS_DO_PEDAGIO = Object.freeze({
  PedagioInput: [
    { campo: 'dataHoraEmissao', regras: [notNull] },
    { campo: 'codigoMunicipioOrigem', regras: [notNull, min(0), max(9999999)] },
    { campo: 'ufMunicipioOrigem', regras: [notNull, size(2, 2)] },
    { campo: 'cst', regras: [notNull, size(3, 3)] },
    { campo: 'cClassTrib', regras: [notNull, size(6, 6)] },
    { campo: 'baseCalculo', regras: [notNull, positiveOrZero, digits(13, 2)] },
    { campo: 'trechos', regras: [notEmpty], lista: 'TrechoPedagioInput' },
  ],
  TrechoPedagioInput: [
    { campo: 'numero', regras: [notNull, min(1)] },
    { campo: 'municipio', regras: [notNull, min(0), max(9999999)] },
    { campo: 'uf', regras: [notNull, size(2, 2)] },
    { campo: 'extensao', regras: [notNull, positive] },
  ],
});
