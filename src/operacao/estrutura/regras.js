import { REGRAS } from '../../validacao/index.js';
import { CAMPOS_DOS_COMPONENTES } from '../entrada.js';

/*
 * Regras de estrutura da entrada, transcritas das anotações de validação dos modelos de entrada
 * do original, na ordem de declaração dos campos e das anotações. `tipo` indica um grupo validado
 * em cascata; `lista` uma lista cujos elementos são validados em cascata.
 */

const { notNull, notEmpty, positiveOrZero, min, max, size, digits, decimalMax, decimalMin } = REGRAS;
const somenteDigitos = REGRAS.pattern('\\d+', 'Informar somente dígitos');

const percentualNominal = [positiveOrZero, digits(3, 4), decimalMax('100.00')];

/** @type {Record<string, { campo: string, regras: object[], tipo?: string, lista?: string }[]>} */
export const MODELOS = Object.freeze({
  OperacaoInput: [
    { campo: 'id', regras: [notNull] },
    { campo: 'versao', regras: [notNull] },
    { campo: 'dhFatoGerador', regras: [] },
    { campo: 'dataHoraEmissao', regras: [] },
    { campo: 'municipio', regras: [notNull, min(0), max(9999999)] },
    { campo: 'uf', regras: [size(2, 2)] },
    { campo: 'tpDoc', regras: [min(1), max(999)] },
    { campo: 'gCompraGov', regras: [], tipo: 'CompraGovernamentalInput' },
    { campo: 'itens', regras: [notEmpty], lista: 'ItemOperacaoInput' },
  ],
  CompraGovernamentalInput: [
    { campo: 'tpEnteGov', regras: [notNull] },
    { campo: 'tpOperGov', regras: [] },
  ],
  ItemOperacaoInput: [
    { campo: 'numero', regras: [notNull, min(1), max(9999999)] },
    { campo: 'ncm', regras: [] },
    { campo: 'nbs', regras: [] },
    { campo: 'cst', regras: [notNull, somenteDigitos, size(3, 3)] },
    { campo: 'cClassTrib', regras: [notNull, somenteDigitos, size(6, 6)] },
    { campo: 'baseCalculo', regras: [positiveOrZero, digits(13, 2)] },
    { campo: 'quantidade', regras: [digits(11, 4)] },
    { campo: 'unidade', regras: [] },
    { campo: 'impostoSeletivo', regras: [], tipo: 'ImpostoSeletivoInput' },
    { campo: 'tributacaoRegular', regras: [], tipo: 'TributacaoRegularInput' },
    { campo: 'gComponentesBC', regras: [], tipo: 'ComponentesBaseCalculoInput' },
    { campo: 'aliquotasNominais', regras: [], tipo: 'AliquotasNominaisInput' },
    { campo: 'combustivel', regras: [], tipo: 'CombustivelInput' },
  ],
  ImpostoSeletivoInput: [
    { campo: 'cst', regras: [notNull, somenteDigitos, size(3, 3)] },
    { campo: 'cClassTrib', regras: [notNull, somenteDigitos, size(6, 6)] },
    { campo: 'baseCalculo', regras: [notNull, positiveOrZero, digits(13, 2)] },
    { campo: 'quantidade', regras: [positiveOrZero, digits(11, 4)] },
    { campo: 'unidade', regras: [] },
    { campo: 'impostoInformado', regras: [positiveOrZero, digits(13, 2)] },
  ],
  TributacaoRegularInput: [
    { campo: 'cst', regras: [notNull, somenteDigitos, size(3, 3)] },
    { campo: 'cClassTrib', regras: [notNull, somenteDigitos, size(6, 6)] },
  ],
  ComponentesBaseCalculoInput: CAMPOS_DOS_COMPONENTES.map((campo) => ({ campo, regras: [positiveOrZero] })),
  AliquotasNominaisInput: [
    { campo: 'cbs', regras: percentualNominal },
    { campo: 'ibsEstadual', regras: percentualNominal },
    { campo: 'ibsMunicipal', regras: percentualNominal },
    { campo: 'impostoSeletivo', regras: [], tipo: 'AliquotasNominaisImpostoSeletivo' },
  ],
  CombustivelInput: [
    { campo: 'codigo', regras: [] },
    { campo: 'biocombustivel', regras: [] },
    { campo: 'percentualBiocombustivel', regras: [positiveOrZero, decimalMax('99.99')] },
    { campo: 'variacaoPontoPercentual', regras: [] },
    { campo: 'adRemCbs', regras: [decimalMin('0.00')] },
    { campo: 'adRemCbsBiocombustivel', regras: [decimalMin('0.00')] },
    { campo: 'adRemIbs', regras: [decimalMin('0.00')] },
    { campo: 'adRemIbsBiocombustivel', regras: [decimalMin('0.00')] },
  ],
  AliquotasNominaisImpostoSeletivo: [
    { campo: 'adValorem', regras: percentualNominal },
    { campo: 'adRem', regras: [decimalMin('0.00')] },
  ],
});
