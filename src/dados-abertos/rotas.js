import { ErroParametroAusente, ErroParametroInvalido } from '../erros/index.js';
import { ID_CBS, ID_IBS_MUN, ID_IBS_UF, ID_IS } from './servico.js';

/*
 * Rotas dos dados abertos com os caminhos e parâmetros do original (prefixo
 * `/calculadora/dados-abertos`). A conversão de parâmetros segue a do framework do original:
 * texto vazio equivale a ausente, data no formato ISO estrito, inteiro decimal ou hexadecimal e
 * enumerado pelo nome exato.
 */

const PREFIXO = '/calculadora/dados-abertos';
const DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAIOR_LONG = 2n ** 63n - 1n;
const MENOR_LONG = -(2n ** 63n);

function dataValida(texto) {
  const partes = DATA_ISO.exec(texto);
  if (partes === null) return false;
  const [ano, mes, dia] = partes.slice(1).map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  data.setUTCFullYear(ano);
  return data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;
}

function inteiroLongo(texto) {
  const limpo = texto.trim();
  const hexadecimal = /^([+-]?)(?:0[xX]|#)([0-9a-fA-F]+)$/.exec(limpo);
  let valor;
  if (hexadecimal) valor = BigInt(`0x${hexadecimal[2]}`) * (hexadecimal[1] === '-' ? -1n : 1n);
  else if (/^[+-]?[0-9]+$/.test(limpo)) valor = BigInt(limpo);
  else return null;
  return valor > MAIOR_LONG || valor < MENOR_LONG ? null : Number(valor);
}

const CONVERSORES = {
  texto: (valor) => valor,
  data(valor, nome) {
    if (!dataValida(valor)) throw new ErroParametroInvalido(nome, valor);
    return valor;
  },
  longo(valor, nome) {
    const numero = inteiroLongo(valor);
    if (numero === null) throw new ErroParametroInvalido(nome, valor);
    return numero;
  },
  papel(valor, nome) {
    const papel = { FORNECEDOR: 'Fornecedor', ADQUIRENTE: 'Adquirente' }[valor.trim()];
    if (papel === undefined) throw new ErroParametroInvalido(nome, valor);
    return papel;
  },
};

/**
 * Valor convertido do parâmetro. Vazio conta como ausente, exceto para texto, que o framework
 * entrega como está.
 */
function lerParametro(parametros, nome, tipo, obrigatorio) {
  const bruto = parametros[nome];
  const vazio = bruto === undefined || bruto === null || (tipo !== 'texto' && String(bruto).trim() === '');
  if (vazio) {
    if (obrigatorio) throw new ErroParametroAusente(nome);
    return null;
  }
  return CONVERSORES[tipo](String(bruto), nome);
}

const obrigatorio = (nome, tipo = 'texto') => ({ nome, tipo, obrigatorio: true });
const opcional = (nome, tipo = 'texto') => ({ nome, tipo, obrigatorio: false });
const data = obrigatorio('data', 'data');

/** Rotas: caminho, parâmetros de consulta e a chamada ao serviço; `aviso` marca as que enviam o aviso de dados simulados. */
const ROTAS = [
  ['/ufs', [], (s) => s.consultarUfs()],
  ['/ufs/municipios', [obrigatorio('siglaUf')], (s, p) => s.consultarMunicipiosPorSiglaUf(p.siglaUf)],
  ['/situacoes-tributarias/cbs-ibs', [opcional('siglaDfe'), data], (s, p) => s.consultarCstsComClassificacoesCbsIbs(p.siglaDfe, p.data)],
  ['/situacoes-tributarias/is', [opcional('siglaDfe'), data], (s, p) => s.consultarCstsComClassificacoesIs(p.siglaDfe, p.data)],
  ['/situacoes-tributarias/imposto-seletivo', [data], (s, p) => s.consultarSituacoesTributarias(ID_IS, p.data)],
  ['/classificacoes-tributarias/cbs-ibs', [data], (s, p) => s.consultarClassificacoesCbsIbs(p.data)],
  [
    '/classificacoes-tributarias/cbs-ibs/por-atores',
    [data, opcional('fornecedor', 'longo'), opcional('adquirente', 'longo'), opcional('siglaDfe')],
    (s, p) => s.consultarClassificacoesCbsIbsPorAtores(p.data, p.fornecedor, p.adquirente, p.siglaDfe),
  ],
  ['/classificacoes-tributarias/imposto-seletivo', [data], (s, p) => s.consultarClassificacoesImpostoSeletivo(p.data), { aviso: true }],
  ['/classificacoes-tributarias/nbs', [obrigatorio('nbs'), data], (s, p) => s.listarClassificacoesPorNbs(p.nbs, p.data)],
  [
    '/classificacoes-tributarias/nbs-aplicavel',
    [obrigatorio('cClassTrib'), obrigatorio('nbs'), obrigatorio('dataOcorrenciaFatoGerador', 'data')],
    (s, p) => s.validarNbsAplicavel(p.cClassTrib, p.nbs, p.dataOcorrenciaFatoGerador),
  ],
  [
    '/classificacoes-tributarias/ncm-aplicavel',
    [obrigatorio('cClassTrib'), obrigatorio('ncm'), obrigatorio('dataOcorrenciaFatoGerador', 'data')],
    (s, p) => s.validarNcmAplicavel(p.cClassTrib, p.ncm, p.dataOcorrenciaFatoGerador),
  ],
  ['/classificacoes-tributarias/cbs-ibs/class-trib/{cClassTrib}', [data], (s, p) => s.consultarClassificacaoCbsIbsPorCodigo(p.cClassTrib, p.data)],
  ['/classificacoes-tributarias/is/class-trib/{cClassTrib}', [data], (s, p) => s.consultarClassificacaoIsPorCodigo(p.cClassTrib, p.data)],
  ['/classificacoes-tributarias/imposto-seletivo/{cst}', [data], (s, p) => s.consultarClassificacoesPorCst(p.cst, ['IS'], p.data)],
  ['/classificacoes-tributarias/cbs-ibs/{cst}', [data], (s, p) => s.consultarClassificacoesPorCst(p.cst, ['CBS', 'IBS'], p.data)],
  ['/classificacoes-tributarias/cbs-ibs/{siglaDfe}/{cClassTrib}', [data], (s, p) => s.consultarValidadeDfe(p.siglaDfe, p.cClassTrib, p.data)],
  ['/classificacoes-tributarias/{idSituacaoTributaria:longo}', [data], (s, p) => s.consultarClassificacoesPorIdSituacao(p.idSituacaoTributaria, p.data)],
  ['/ncm', [obrigatorio('ncm'), data], (s, p) => s.consultarNcm(p.ncm, p.data), { aviso: (resultado) => resultado.tributadoPeloImpostoSeletivo }],
  ['/ncm/vigentes', [data], (s, p) => s.consultarNcmsVigentes(p.data)],
  ['/nbs', [obrigatorio('nbs'), data], (s, p) => s.consultarNbs(p.nbs, p.data), { aviso: (resultado) => resultado.tributadoPeloImpostoSeletivo }],
  ['/nbs/lista', [data], (s, p) => s.listarNbs(p.data)],
  ['/nbs-aplicaveis', [obrigatorio('cClassTrib'), data], (s, p) => s.listarNbsAplicaveisPorClassificacao(p.cClassTrib, p.data)],
  ['/fundamentacoes-legais', [data], (s, p) => s.consultarFundamentacoesLegais(p.data)],
  ['/aliquota-uniao', [data], (s, p) => s.consultarAliquota(ID_CBS, null, null, p.data), { aviso: true }],
  ['/aliquota-uf', [obrigatorio('codigoUf', 'longo'), data], (s, p) => s.consultarAliquota(ID_IBS_UF, p.codigoUf, null, p.data), { aviso: true }],
  [
    '/aliquota-municipio',
    [obrigatorio('codigoMunicipio', 'longo'), data],
    (s, p) => s.consultarAliquota(ID_IBS_MUN, null, p.codigoMunicipio, p.data),
    { aviso: true },
  ],
  ['/dfe/grupos', [opcional('data', 'data')], (s, p, { hoje }) => s.consultarTiposDfeAgrupados(p.data ?? hoje())],
  ['/versao', [], (s, p, { aplicacao }) => s.consultarVersao(aplicacao)],
  ['/redutores-compra-governamental', [], (s) => s.consultarRedutoresCompraGovernamental()],
  ['/transferencias-cbs', [], (s) => s.consultarTransferenciasCbs()],
  ['/transferencias-ibs', [], (s) => s.consultarTransferenciasIbs()],
  ['/nomenclatura/{siglaDfe}/{cClassTrib}', [data], (s, p) => s.consultarNomenclatura(p.siglaDfe, p.cClassTrib, p.data)],
  ['/ator/grupos', [data, opcional('papel', 'papel')], (s, p) => s.consultarAtoresAgrupados(p.data, p.papel)],
].map(([modelo, parametros, executar, opcoes = {}]) => ({ modelo, segmentos: modelo.split('/').slice(1), parametros, executar, ...opcoes }));

const quantidadeDeVariaveis = ({ segmentos }) => segmentos.filter((s) => s.startsWith('{')).length;

/** Ordem de escolha do framework: menos variáveis primeiro, como o padrão mais específico. */
const ROTAS_POR_ESPECIFICIDADE = [...ROTAS].sort((a, b) => quantidadeDeVariaveis(a) - quantidadeDeVariaveis(b));

function casar(rota, segmentos) {
  if (rota.segmentos.length !== segmentos.length) return null;
  const variaveis = {};
  for (const [indice, modelo] of rota.segmentos.entries()) {
    const valor = segmentos[indice];
    const variavel = /^\{(\w+)(?::(\w+))?}$/.exec(modelo);
    if (variavel === null) {
      if (modelo !== valor) return null;
    } else {
      if (valor === '') return null;
      variaveis[variavel[1]] = { valor: decodeURIComponent(valor), tipo: variavel[2] ?? 'texto' };
    }
  }
  return variaveis;
}

/** Data de hoje no fuso local, para a única consulta em que a data é opcional. */
function hojeLocal() {
  const agora = new Date();
  const doisDigitos = (numero) => String(numero).padStart(2, '0');
  return `${agora.getFullYear()}-${doisDigitos(agora.getMonth() + 1)}-${doisDigitos(agora.getDate())}`;
}

/**
 * Executa uma consulta de dados abertos pelo caminho e pelos parâmetros, como o controlador do
 * original.
 *
 * @param {ReturnType<typeof import('./servico.js').criarServicoDeDadosAbertos>} servico
 * @param {string} caminho por exemplo `/calculadora/dados-abertos/ncm` ou só `/ncm`
 * @param {Record<string, string | undefined>} [parametros]
 * @param {{ hoje?: () => string, aplicacao?: { versaoAplicacao?: string | null, perfis?: string[] } }} [opcoes] data
 *   de hoje (`yyyy-MM-dd`), usada quando `/dfe/grupos` vem sem data, e versão da aplicação para `/versao`
 * @returns {{ corpo: unknown, avisoDadosSimulados: number | null }}
 * @throws {Error} rota inexistente (`RangeError`), parâmetro ausente ou inválido, ou erro da consulta
 */
export function consultarDadosAbertos(servico, caminho, parametros = {}, { hoje = hojeLocal, aplicacao } = {}) {
  const relativo = caminho.startsWith(PREFIXO) ? caminho.slice(PREFIXO.length) : caminho;
  const segmentos = relativo.split('/').slice(1);
  for (const rota of ROTAS_POR_ESPECIFICIDADE) {
    const variaveis = casar(rota, segmentos);
    if (variaveis === null) continue;
    const valores = {};
    for (const [nome, { valor, tipo }] of Object.entries(variaveis)) valores[nome] = CONVERSORES[tipo](valor, nome);
    for (const { nome, tipo, obrigatorio: exigido } of rota.parametros) valores[nome] = lerParametro(parametros, nome, tipo, exigido);
    const corpo = rota.executar(servico, valores, { hoje, aplicacao });
    const comAviso = typeof rota.aviso === 'function' ? rota.aviso(corpo) : rota.aviso === true;
    return { corpo, avisoDadosSimulados: comAviso ? servico.avisoPorData(valores.data) : null };
  }
  throw new RangeError(`Rota de dados abertos inexistente: ${caminho}`);
}

export { ROTAS };
