import { Decimal, lerJsonDecimal } from '../numerico/index.js';
import { criarErro } from '../erros/index.js';
import { ErroLeituraEntrada } from './erro-leitura.js';
import { codigoDoEnte, codigoDaOperacaoGovernamental } from './entes-governamentais.js';

/**
 * Operação de entrada já convertida: valores decimais são `Decimal`, códigos inteiros são
 * `number` e os enumerados de compra governamental são os seus códigos.
 *
 * @typedef {object} OperacaoDeEntrada
 * @property {string | null} id
 * @property {string | null} versao
 * @property {string | null} dhFatoGerador data e hora com deslocamento, em ISO 8601
 * @property {string | null} dataHoraEmissao campo antigo, usado quando `dhFatoGerador` falta
 * @property {number | null} municipio
 * @property {string | null} uf
 * @property {number | null} tpDoc
 * @property {{ tpEnteGov: number | null, tpOperGov: number | null } | null} gCompraGov
 * @property {(ItemDeEntrada | null)[] | null} itens nulo quando não informado, o que a validação de estrutura rejeita
 */

/**
 * @typedef {object} ItemDeEntrada
 * @property {number | null} numero
 * @property {string | null} ncm
 * @property {string | null} nbs
 * @property {string | null} cst
 * @property {string | null} cClassTrib
 * @property {Decimal | null} baseCalculo
 * @property {Decimal | null} quantidade
 * @property {string | null} unidade
 * @property {object | null} impostoSeletivo
 * @property {{ cst: string, cClassTrib: string } | null} tributacaoRegular
 * @property {Record<string, Decimal | null> | null} gComponentesBC
 * @property {object | null} aliquotasNominais
 * @property {CombustivelDeEntrada | null} combustivel
 */

/**
 * Dados do combustível no regime específico (LC 214/2025, arts. 172 a 180). As alíquotas ad rem,
 * em reais por litro ou quilograma, prevalecem sobre as cadastradas.
 *
 * @typedef {object} CombustivelDeEntrada
 * @property {string | null} codigo GASOLINA, EAC, DIESEL, BIODIESEL, GLP, EHC, QAV ou OLEO_COMBUSTIVEL
 * @property {string | null} biocombustivel biocombustível da mistura; o padrão é o do combustível
 * @property {Decimal | null} percentualBiocombustivel percentual do biocombustível na mistura
 * @property {Decimal | null} variacaoPontoPercentual diferença, em pontos percentuais, entre a mistura e o percentual obrigatório
 * @property {Decimal | null} adRemCbs
 * @property {Decimal | null} adRemCbsBiocombustivel
 * @property {Decimal | null} adRemIbs
 * @property {Decimal | null} adRemIbsBiocombustivel
 */

export { ErroLeituraEntrada };

export const CAMPOS_DOS_COMPONENTES = Object.freeze([
  'vProd', 'vFrete', 'vSeg', 'vOutro', 'vII', 'vIS', 'vDesc', 'vPIS', 'vCOFINS', 'vICMS',
  'vICMSUFDest', 'vFCP', 'vFCPUFDest', 'vICMSMono', 'vISSQN',
]);

const ausente = (valor) => valor === null || valor === undefined;

function decimal(valor) {
  return ausente(valor) ? null : Decimal.de(valor);
}

function inteiro(valor) {
  if (ausente(valor)) return null;
  const numero = valor instanceof Decimal ? Number(valor.paraInteiro()) : Number(valor);
  if (!Number.isInteger(numero)) throw new ErroLeituraEntrada(`Valor inteiro inválido: ${valor}`);
  return numero;
}

const texto = (valor) => (ausente(valor) ? null : String(valor));

const FORMATO_DATA_HORA = /^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.[0-9]{1,9})?(?:([+-])([0-9]{2}):([0-9]{2})|Z)$/;
const ehBissexto = (ano) => ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0);
const DIAS_DO_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function dataHoraValida(partes) {
  const [ano, mes, dia, hora, minuto, segundo] = partes.slice(1, 7).map(Number);
  if (mes < 1 || mes > 12) return false;
  const diasNoMes = mes === 2 && ehBissexto(ano) ? 29 : DIAS_DO_MES[mes - 1];
  if (dia < 1 || dia > diasNoMes || hora > 23 || minuto > 59 || segundo > 59) return false;
  if (partes[7] === undefined) return true;
  const [horasDoDeslocamento, minutosDoDeslocamento] = [Number(partes[8]), Number(partes[9])];
  return minutosDoDeslocamento <= 59 && horasDoDeslocamento * 60 + minutosDoDeslocamento <= 18 * 60;
}

/**
 * Data e hora com deslocamento obrigatório, formato fixo e data existente no calendário. A fração
 * de segundo é aceita e não altera a data do fato gerador; a calculadora oficial a recusa, embora
 * o formato ISO 8601 a admita.
 *
 * @param {unknown} valor texto lido do JSON
 * @param {string} campo nome do campo, citado na mensagem de erro
 * @returns {string | null} o texto validado, ou nulo se ausente
 */
export function lerDataHora(valor, campo) {
  if (ausente(valor)) return null;
  const textoLido = String(valor);
  const partes = FORMATO_DATA_HORA.exec(textoLido);
  if (partes === null || !dataHoraValida(partes)) {
    throw new ErroLeituraEntrada(
      `Campo '${campo}' [${textoLido}] inválido. Formato esperado: 'yyyy-MM-dd'T'HH:mm:ss[.SSS]XXX'. ` +
        `Exemplo de valor: '2026-01-05T13:45:00-03:00 ou 2026-05-22T10:57:23Z'`,
    );
  }
  return textoLido;
}

function converterGrupo(bruto, conversao) {
  return ausente(bruto) ? null : conversao(bruto);
}

function converterImpostoSeletivo(bruto) {
  return {
    cst: texto(bruto.cst),
    cClassTrib: texto(bruto.cClassTrib),
    baseCalculo: decimal(bruto.baseCalculo),
    quantidade: decimal(bruto.quantidade),
    unidade: texto(bruto.unidade),
    impostoInformado: decimal(bruto.impostoInformado),
  };
}

function converterAliquotasNominais(bruto) {
  return {
    cbs: decimal(bruto.cbs),
    ibsEstadual: decimal(bruto.ibsEstadual),
    ibsMunicipal: decimal(bruto.ibsMunicipal),
    impostoSeletivo: converterGrupo(bruto.impostoSeletivo, (is) => ({
      adValorem: decimal(is.adValorem),
      adRem: decimal(is.adRem),
    })),
  };
}

function converterCombustivel(bruto) {
  return {
    codigo: texto(bruto.codigo),
    biocombustivel: texto(bruto.biocombustivel),
    percentualBiocombustivel: decimal(bruto.percentualBiocombustivel),
    variacaoPontoPercentual: decimal(bruto.variacaoPontoPercentual),
    adRemCbs: decimal(bruto.adRemCbs),
    adRemCbsBiocombustivel: decimal(bruto.adRemCbsBiocombustivel),
    adRemIbs: decimal(bruto.adRemIbs),
    adRemIbsBiocombustivel: decimal(bruto.adRemIbsBiocombustivel),
  };
}

function converterComponentes(bruto) {
  return Object.fromEntries(CAMPOS_DOS_COMPONENTES.map((campo) => [campo, decimal(bruto[campo])]));
}

/**
 * @param {Record<string, any>} bruto
 * @returns {ItemDeEntrada}
 */
export function converterItem(bruto) {
  return {
    numero: inteiro(bruto.numero),
    ncm: texto(bruto.ncm),
    nbs: texto(bruto.nbs),
    cst: texto(bruto.cst),
    cClassTrib: texto(bruto.cClassTrib),
    baseCalculo: decimal(bruto.baseCalculo),
    quantidade: decimal(bruto.quantidade),
    unidade: texto(bruto.unidade),
    impostoSeletivo: converterGrupo(bruto.impostoSeletivo, converterImpostoSeletivo),
    tributacaoRegular: converterGrupo(bruto.tributacaoRegular, (tr) => ({
      cst: texto(tr.cst),
      cClassTrib: texto(tr.cClassTrib),
    })),
    gComponentesBC: converterGrupo(bruto.gComponentesBC, converterComponentes),
    aliquotasNominais: converterGrupo(bruto.aliquotasNominais, converterAliquotasNominais),
    combustivel: converterGrupo(bruto.combustivel, converterCombustivel),
  };
}

function converterItens(bruto) {
  if (ausente(bruto)) return null;
  if (!Array.isArray(bruto)) throw new ErroLeituraEntrada('Campo itens deve ser uma lista');
  if (bruto.some(ausente)) throw new ErroLeituraEntrada('Campo itens não pode conter item nulo');
  return bruto.map(converterItem);
}

function converterCompraGovernamental(bruto) {
  return {
    tpEnteGov: codigoDoEnte(inteiro(bruto.tpEnteGov)),
    tpOperGov: codigoDaOperacaoGovernamental(inteiro(bruto.tpOperGov)),
  };
}

/**
 * Converte a operação recebida (objeto já lido do JSON) para o modelo de entrada do motor. Os
 * números podem chegar como `Decimal`, texto ou `number`; a leitura por {@link lerOperacaoJson}
 * preserva a escala do texto.
 *
 * @param {Record<string, any>} bruto
 * @returns {OperacaoDeEntrada}
 * @throws {ErroLeituraEntrada} enumerado de compra governamental desconhecido ou inteiro inválido
 */
export function converterOperacao(bruto) {
  return {
    id: texto(bruto.id),
    versao: texto(bruto.versao),
    dhFatoGerador: lerDataHora(bruto.dhFatoGerador, 'dhFatoGerador'),
    dataHoraEmissao: lerDataHora(bruto.dataHoraEmissao, 'dataHoraEmissao'),
    municipio: inteiro(bruto.municipio),
    uf: texto(bruto.uf),
    tpDoc: inteiro(bruto.tpDoc),
    gCompraGov: converterGrupo(bruto.gCompraGov, converterCompraGovernamental),
    itens: converterItens(bruto.itens),
  };
}

/**
 * Lê o texto JSON da operação mantendo cada número como `Decimal` com a escala do texto.
 * @param {string} textoJson
 * @returns {OperacaoDeEntrada}
 */
export function lerOperacaoJson(textoJson) {
  let bruto;
  try {
    bruto = lerJsonDecimal(textoJson);
  } catch (causa) {
    throw new ErroLeituraEntrada(causa instanceof Error ? causa.message : String(causa));
  }
  return converterOperacao(bruto);
}

/**
 * Data do fato gerador (yyyy-MM-dd): a data local de `dhFatoGerador` ou, na falta dele, de
 * `dataHoraEmissao`.
 * @param {OperacaoDeEntrada} operacao
 * @returns {string}
 * @throws {import('../erros/index.js').ErroDominio} DataFatoGeradorNaoInformadaException
 */
export function dataDoFatoGerador(operacao) {
  const instante = operacao.dhFatoGerador ?? operacao.dataHoraEmissao;
  if (ausente(instante)) throw criarErro('DataFatoGeradorNaoInformadaException');
  return instante.slice(0, 10);
}

/** Ano do fato gerador. */
export const anoDoFatoGerador = (operacao) => Number(dataDoFatoGerador(operacao).slice(0, 4));

/** Tipo de ente da compra governamental, ou nulo. */
export const tipoEnteDaOperacao = (operacao) => operacao.gCompraGov?.tpEnteGov ?? null;
