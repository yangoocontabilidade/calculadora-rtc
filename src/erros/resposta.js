import {
  CODIGOS_VALIDACAO,
  ESTADO_ITEM,
  TIPO_PROBLEMA_PADRAO,
  TIPO_PROBLEMA_PARAMETRO_INVALIDO,
  buscarEntrada,
  buscarEntradaPorCodigo,
} from './catalogo.js';
import { ErroDominio } from './erro-dominio.js';
import { ErroEstruturaEntrada, ErroLeituraEntrada, ErroParametroAusente, ErroParametroInvalido } from './erros-de-requisicao.js';

const STATUS_ERRO_INTERNO = 500;
const STATUS_REQUISICAO_INVALIDA = 400;

/** Descrição de um erro sem entrada no catálogo, que o original trata como erro de sistema não previsto. */
function descricaoDeErroNaoCatalogado(excecao) {
  return {
    excecao,
    codigo: null,
    ...TIPO_PROBLEMA_PADRAO,
    status: STATUS_ERRO_INTERNO,
    estado: ESTADO_ITEM.FALHA_TECNICA,
    campo: null,
    alcancavel: true,
  };
}

/**
 * Resolve o que o catálogo sabe sobre um erro. Só erros de domínio cuja exceção consta do catálogo
 * têm entrada; qualquer outro vira erro de sistema não previsto, com situação 500.
 * @param {unknown} erro
 */
export function descreverErro(erro) {
  const entrada = erro instanceof ErroDominio ? buscarEntrada(erro.excecao) : undefined;
  if (entrada === undefined) return descricaoDeErroNaoCatalogado(erro?.constructor?.name ?? null);
  const { excecao, codigo, tipoProblema, titulo, caminho, status, estado, campo, alcancavel } = entrada;
  return { excecao, codigo, tipoProblema, titulo, caminho, status, estado, campo, alcancavel };
}

/**
 * Título e descrição de um código REG, CAL ou VAL, como o serviço de consulta de erros do original.
 * @param {string|null|undefined} codigo
 * @returns {{ codigo: string, titulo: string, descricao: string }|undefined}
 */
export function buscarPorCodigo(codigo) {
  if (codigo === null || codigo === undefined) return undefined;
  const origem = buscarEntradaPorCodigo(codigo) ?? CODIGOS_VALIDACAO.find((validacao) => validacao.codigo === codigo);
  if (origem === undefined) return undefined;
  return { codigo, titulo: origem.titulo, descricao: origem.descricao };
}

const textoDoInstante = (instante) => (instante instanceof Date ? instante.toISOString() : instante);

function montarProblema({ caminho, titulo }, status, detalhe, { baseUrl, instante }) {
  if (typeof baseUrl !== 'string' || instante === undefined) {
    throw new TypeError('baseUrl e instante são obrigatórios');
  }
  return {
    type: `${baseUrl}/errors/${caminho}`,
    title: titulo,
    status,
    detail: detalhe,
    timestamp: textoDoInstante(instante),
  };
}

/**
 * Corpo da resposta de erro do modo normal para um erro de domínio ou de sistema.
 * @param {unknown} erro
 * @param {{ baseUrl: string, instante: Date|string }} opcoes `baseUrl` no formato `esquema://host`.
 */
export function paraRespostaDeErro(erro, opcoes) {
  if (erro instanceof ErroEstruturaEntrada) return respostaDeCamposInvalidos(erro.violacoes, opcoes);
  if (erro instanceof ErroLeituraEntrada) return respostaDeCorpoIlegivel(erro.message, opcoes);
  if (erro instanceof ErroParametroInvalido) return respostaDeParametroInvalido(erro, opcoes);
  if (erro instanceof ErroParametroAusente) return respostaDeParametroAusente(erro);
  const { caminho, titulo, status } = descreverErro(erro);
  return montarProblema({ caminho, titulo }, status, erro?.message, opcoes);
}

/**
 * Resposta para violações de validação de campos da requisição.
 * @param {{ campo: string, mensagem: string }[]} violacoes
 * @param {{ baseUrl: string, instante: Date|string }} opcoes
 */
export function respostaDeCamposInvalidos(violacoes, opcoes) {
  const detalhe = violacoes.reduce(
    (texto, { campo, mensagem }) => `${texto}[${campo}: ${mensagem}] `,
    'Um ou mais campos são inválidos - ',
  );
  const tipo = { ...TIPO_PROBLEMA_PADRAO, titulo: 'Campos inválidos.' };
  return montarProblema(tipo, STATUS_REQUISICAO_INVALIDA, detalhe, opcoes);
}

/**
 * Resposta para parâmetro de requisição de tipo incompatível.
 * @param {{ propriedade: string, valor: unknown }} parametro
 * @param {{ baseUrl: string, instante: Date|string }} opcoes
 */
export function respostaDeParametroInvalido({ propriedade, valor }, opcoes) {
  const detalhe = `Parâmetro inválido [${propriedade}: ${valor}] `;
  return montarProblema(TIPO_PROBLEMA_PARAMETRO_INVALIDO, STATUS_REQUISICAO_INVALIDA, detalhe, opcoes);
}

/**
 * Resposta para corpo de requisição ilegível; o detalhe é a mensagem do leitor.
 * @param {string} mensagem
 * @param {{ baseUrl: string, instante: Date|string }} opcoes
 */
export function respostaDeCorpoIlegivel(mensagem, opcoes) {
  return montarProblema(TIPO_PROBLEMA_PADRAO, STATUS_REQUISICAO_INVALIDA, mensagem, opcoes);
}

/**
 * Resposta padrão do framework do original para parâmetro obrigatório ausente, que não passa
 * pelo tratador próprio e por isso não tem tipo nem instante.
 * @param {ErroParametroAusente} erro
 */
export function respostaDeParametroAusente(erro) {
  return { type: 'about:blank', title: 'Bad Request', status: STATUS_REQUISICAO_INVALIDA, detail: erro.message };
}
