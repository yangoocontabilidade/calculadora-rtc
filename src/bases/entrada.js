import { Decimal, lerJsonDecimal } from '../numerico/index.js';
import { ErroLeituraEntrada } from '../erros/index.js';
import { CAMPOS_DOS_COMPONENTES } from './elementos.js';
import { OPCOES_SIMPLES_NACIONAL, REGIMES_DE_APURACAO, SITUACOES } from './unificada-nfse.js';

/*
 * Conversão das entradas das bases de cálculo para o modelo do motor, com os padrões do
 * original: campo ausente recebe o valor inicial do modelo de entrada; campo enviado como nulo
 * fica nulo, mesmo onde o padrão é zero.
 */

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

/** Campo decimal com padrão zero quando ausente; nulo explícito permanece nulo. */
const decimalComPadraoZero = (bruto, campo) => (bruto[campo] === undefined ? Decimal.ZERO : decimal(bruto[campo], campo));

function converterCampos(bruto, camposComPadraoZero, extras = {}) {
  const convertido = { anoFatoGerador: inteiro(bruto.anoFatoGerador, 'anoFatoGerador'), ...extras };
  for (const campo of camposComPadraoZero) convertido[campo] = decimalComPadraoZero(bruto, campo);
  return convertido;
}

function exigirObjeto(bruto) {
  if (bruto === null || typeof bruto !== 'object' || Array.isArray(bruto)) {
    throw new ErroLeituraEntrada('O corpo da requisição deve ser um objeto JSON');
  }
  return bruto;
}

export const CAMPOS_IS_MERCADORIAS = Object.freeze([
  'valorBem', 'ajusteAcrescimos', 'juros', 'multas', 'encargos', 'freteCobrado', 'outrosTributos', 'demaisImportancias',
  'icms', 'iss', 'cosip', 'ipi', 'descontoIncondicional', 'bonificacao', 'devolucaoVendas',
]);

export const CAMPOS_CBS_IBS_MERCADORIAS = Object.freeze([
  'valorBem', 'ajusteAcrescimos', 'juros', 'multas', 'encargos', 'frete', 'impostoSeletivo', 'outrosTributos',
  'demaisImportancias', 'icms', 'iss', 'pis', 'pisImportacao', 'cofins', 'cofinsImportacao', 'cosip', 'ipi',
  'descontoIncondicional',
]);

export const CAMPOS_NFSE = Object.freeze(['descontoIncondicional', 'vCalcReeRepRes', 'vCalcDedRedIBSCBS', 'iss', 'pis', 'cofins']);

export const converterIsMercadorias = (bruto) => converterCampos(exigirObjeto(bruto), CAMPOS_IS_MERCADORIAS);

export const converterCbsIbsMercadorias = (bruto) => converterCampos(exigirObjeto(bruto), CAMPOS_CBS_IBS_MERCADORIAS);

export function converterNfse(bruto) {
  exigirObjeto(bruto);
  return converterCampos(bruto, CAMPOS_NFSE, { valorServico: decimal(bruto.valorServico, 'valorServico') });
}

/**
 * Natureza da operação aceitando qualquer caixa e acentos comuns; texto não reconhecido vira
 * nulo, e a falta é apontada pela validação de estrutura.
 */
export function lerNatureza(valor) {
  if (ausente(valor)) return null;
  const normalizada = String(valor)
    .toUpperCase()
    .replace(/[ÁÀÃ]/g, 'A')
    .replace(/Ç/g, 'C')
    .replace(/[ÉÊ]/g, 'E')
    .replace(/Í/g, 'I')
    .replace(/[ÓÔÕ]/g, 'O')
    .replace(/Ú/g, 'U')
    .replace(/ /g, '_');
  return normalizada === 'BEM' || normalizada === 'SERVICO' ? normalizada : null;
}

/**
 * Os componentes vêm no mesmo nível dos demais campos do JSON; no modelo do original eles formam
 * um grupo próprio, e é por esse grupo que a validação os nomeia (`componentes.vProd`).
 */
export function converterBaseUnificada(bruto) {
  exigirObjeto(bruto);
  return {
    anoFatoGerador: inteiro(bruto.anoFatoGerador, 'anoFatoGerador'),
    tipoDocumento: inteiro(bruto.tipoDocumento, 'tipoDocumento'),
    natureza: lerNatureza(bruto.natureza),
    componentes: Object.fromEntries(CAMPOS_DOS_COMPONENTES.map((campo) => [campo, decimal(bruto[campo], campo)])),
  };
}

function enumeradoPorCodigo(tabela, nomeDoTipo) {
  return (valor, campo) => {
    if (ausente(valor)) return null;
    const codigo = inteiro(valor, campo);
    if (!Object.hasOwn(tabela, codigo)) throw new ErroLeituraEntrada(`Código inválido para ${nomeDoTipo}: ${codigo}`);
    return tabela[codigo];
  };
}

const lerOpcaoSimplesNacional = enumeradoPorCodigo(OPCOES_SIMPLES_NACIONAL, 'OpcaoSimplesNacional');
const lerRegimeDeApuracao = enumeradoPorCodigo(REGIMES_DE_APURACAO, 'RegimeApuracaoIbsCbsSN');
const NOMES_DAS_SITUACOES = Object.freeze(Object.values(SITUACOES));

/** Situação pelo nome do JSON ou pela posição na enumeração, como o leitor do original aceita. */
function lerSituacao(valor) {
  if (ausente(valor)) return null;
  const textoLido = valor instanceof Decimal ? valor.paraTexto() : String(valor);
  if (NOMES_DAS_SITUACOES.includes(textoLido)) return textoLido;
  if (/^[0-9]+$/.test(textoLido) && Number(textoLido) < NOMES_DAS_SITUACOES.length) return NOMES_DAS_SITUACOES[Number(textoLido)];
  throw new ErroLeituraEntrada(`Situação da operação inválida: ${textoLido}; valores aceitos: ${NOMES_DAS_SITUACOES.join(', ')}`);
}

function converterDocumento(bruto) {
  if (ausente(bruto)) return null;
  return {
    tpAjusteBC: texto(bruto.tpAjusteBC),
    vAjusteAplic: decimal(bruto.vAjusteAplic, 'vAjusteAplic'),
    xTpAjusteBC: texto(bruto.xTpAjusteBC),
  };
}

function converterLocacao(bruto) {
  if (ausente(bruto)) return null;
  return {
    pCopropriedade: decimal(bruto.pCopropriedade, 'pCopropriedade'),
    vTotOper: decimal(bruto.vTotOper, 'vTotOper'),
    vDescIncondTot: decimal(bruto.vDescIncondTot, 'vDescIncondTot'),
    somaAjustesLocImoveis: decimal(bruto.somaAjustesLocImoveis, 'somaAjustesLocImoveis'),
  };
}

export function converterBaseUnificadaNfse(bruto) {
  exigirObjeto(bruto);
  if (!ausente(bruto.documentos) && !Array.isArray(bruto.documentos)) {
    throw new ErroLeituraEntrada('Campo documentos deve ser uma lista');
  }
  return {
    anoFatoGerador: inteiro(bruto.anoFatoGerador, 'anoFatoGerador'),
    opSimpNac: lerOpcaoSimplesNacional(bruto.opSimpNac, 'opSimpNac'),
    situacao: lerSituacao(bruto.situacao),
    vServ: decimal(bruto.vServ, 'vServ'),
    vDescIncond: decimal(bruto.vDescIncond, 'vDescIncond'),
    vISSQN: decimal(bruto.vISSQN, 'vISSQN'),
    vPIS: decimal(bruto.vPIS, 'vPIS'),
    vCOFINS: decimal(bruto.vCOFINS, 'vCOFINS'),
    regApIBSCBSSN: lerRegimeDeApuracao(bruto.regApIBSCBSSN, 'regApIBSCBSSN'),
    documentos: ausente(bruto.documentos) ? null : bruto.documentos.map((documento) => {
      if (ausente(documento)) throw new ErroLeituraEntrada('Campo documentos não pode conter documento nulo');
      return converterDocumento(documento);
    }),
    locacao: converterLocacao(bruto.locacao),
  };
}

/** Lê o texto JSON de uma entrada de base de cálculo mantendo a escala de cada número. */
export function lerJsonDaBase(textoJson) {
  try {
    return lerJsonDecimal(textoJson);
  } catch (causa) {
    throw new ErroLeituraEntrada(causa instanceof Error ? causa.message : String(causa));
  }
}
