import { criarResolvedorDeAliquotaFixa } from '../aliquotas/aliquota-fixa.js';
import { criarResolvedorDoImpostoSeletivo } from '../aliquotas/imposto-seletivo.js';
import { criarResolvedorDaMonofasia } from '../aliquotas/monofasia.js';
import { criarResolvedorDeAliquotas } from '../aliquotas/resolvedor.js';
import { COLUNAS_ESPERADAS } from './colunas-esperadas.js';
import { ErroCarregamentoDeDados } from './erro-carregamento.js';
import { converterTabela } from './esquema.js';
import { construirIndices } from './indices.js';

const ARQUIVO_MANIFESTO = 'MANIFESTO.json';
const ARQUIVO_ALIQUOTAS_GERAIS = 'aliquotas-gerais.json';
const ARQUIVO_ALIQUOTAS_PROPRIAS = 'aliquotas-proprias.json';
const ARQUIVO_IMPOSTO_SELETIVO = 'imposto-seletivo-automatico.json';
const ARQUIVO_ALIQUOTA_FIXA = 'regimes-aliquota-fixa.json';
const ARQUIVO_MONOFASIA = 'monofasia-combustiveis.json';

const nomeDoArquivo = (tabela) => `${tabela}.json`;

/**
 * @typedef {object} Dados
 * @property {string | null} versaoConjuntoDados versão declarada no manifesto, se houver
 * @property {boolean} manifestoVerificado verdadeiro se hash e contagens foram conferidos
 * @property {import('./indices.js').Tabelas} tabelas linhas de cada tabela, com decimais já convertidos
 * @property {ReturnType<typeof construirIndices>} indices estruturas de consulta
 * @property {ReturnType<typeof criarResolvedorDeAliquotas> | null} aliquotas alíquotas gerais e próprias dos entes
 * @property {ReturnType<typeof criarResolvedorDoImpostoSeletivo> | null} impostoSeletivo regras automáticas do Imposto Seletivo
 * @property {ReturnType<typeof criarResolvedorDeAliquotaFixa> | null} aliquotaFixa regimes de alíquota fixa
 * @property {ReturnType<typeof criarResolvedorDaMonofasia> | null} monofasia regime dos combustíveis
 */

async function lerArquivo(fonte, arquivo) {
  try {
    return await fonte.ler(arquivo);
  } catch (causa) {
    throw new ErroCarregamentoDeDados(`Não foi possível ler ${arquivo}: ${causa instanceof Error ? causa.message : causa}`);
  }
}

/**
 * Arquivo opcional: devolve o valor padrão quando a fonte não o tem. Arquivo presente com JSON
 * inválido interrompe a carga, para que um erro de edição não desligue as alíquotas em silêncio.
 */
async function lerOpcional(fonte, arquivo, padrao) {
  try {
    return await fonte.ler(arquivo);
  } catch (causa) {
    if (causa instanceof SyntaxError) throw new ErroCarregamentoDeDados(`${arquivo}: JSON inválido: ${causa.message}`);
    return padrao;
  }
}

/** Monta o resolvedor de um arquivo opcional; uma estrutura inválida interrompe a carga com o nome do arquivo. */
function montar(arquivo, criar) {
  try {
    return criar();
  } catch (causa) {
    const mensagem = causa instanceof Error ? causa.message : String(causa);
    throw new ErroCarregamentoDeDados(/^[\w-]+\.json: /.test(mensagem) ? mensagem : `${arquivo}: ${mensagem}`);
  }
}

/**
 * Tabela de alíquotas gerais e alíquotas próprias dos entes. Sem a tabela não há preenchimento
 * automático: a partir de 2027 as alíquotas nominais voltam a ser exigidas na entrada, como na
 * calculadora oficial.
 */
async function carregarAliquotas(fonte) {
  const tabela = await lerOpcional(fonte, ARQUIVO_ALIQUOTAS_GERAIS, null);
  if (tabela === null) return null;
  const proprias = await lerOpcional(fonte, ARQUIVO_ALIQUOTAS_PROPRIAS, []);
  return montar(ARQUIVO_ALIQUOTAS_GERAIS, () => criarResolvedorDeAliquotas(tabela, proprias));
}

/** Regras automáticas do Imposto Seletivo; sem o arquivo, a alíquota volta a ser exigida na entrada. */
async function carregarImpostoSeletivo(fonte) {
  const tabela = await lerOpcional(fonte, ARQUIVO_IMPOSTO_SELETIVO, null);
  return tabela === null ? null : montar(ARQUIVO_IMPOSTO_SELETIVO, () => criarResolvedorDoImpostoSeletivo(tabela));
}

/**
 * Regimes de alíquota fixa. Sem este arquivo ou sem as alíquotas gerais, que dão a proporção entre
 * os tributos, essas classificações seguem sem cálculo (CAL-007).
 */
async function carregarAliquotaFixa(fonte) {
  const tabela = await lerOpcional(fonte, ARQUIVO_ALIQUOTA_FIXA, null);
  return tabela === null ? null : montar(ARQUIVO_ALIQUOTA_FIXA, () => criarResolvedorDeAliquotaFixa(tabela));
}

/** Regime dos combustíveis; sem o arquivo, todas as alíquotas da monofasia devem ser informadas. */
async function carregarMonofasia(fonte) {
  const tabela = await lerOpcional(fonte, ARQUIVO_MONOFASIA, null);
  return tabela === null ? null : montar(ARQUIVO_MONOFASIA, () => criarResolvedorDaMonofasia(tabela));
}

async function calcularSha256(bytes) {
  const resumo = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes));
  return Array.from(resumo, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Confere o hash do arquivo e a contagem de linhas contra a entrada do manifesto. */
async function verificarArquivo(fonte, entrada, arquivo, conteudo) {
  if (!entrada) {
    throw new ErroCarregamentoDeDados(`${arquivo} não consta do manifesto`);
  }
  const hash = await calcularSha256(await fonte.lerBytes(arquivo));
  if (hash !== entrada.sha256) {
    throw new ErroCarregamentoDeDados(`Hash divergente em ${arquivo}: esperado ${entrada.sha256}, obtido ${hash}`);
  }
  if (entrada.linhas !== conteudo.linhas.length) {
    throw new ErroCarregamentoDeDados(
      `Contagem divergente em ${arquivo}: esperadas ${entrada.linhas} linhas, lidas ${conteudo.linhas.length}`,
    );
  }
}

/**
 * Lê as tabelas exigidas pelas consultas, confere a estrutura e monta os índices. Uma tabela
 * ausente ou com colunas diferentes das esperadas interrompe o carregamento.
 *
 * Se a fonte oferece os bytes dos arquivos, o hash SHA-256 e a contagem de linhas de cada
 * tabela são conferidos contra o manifesto, a menos que `verificarManifesto` seja falso.
 *
 * @param {import('./fonte.js').FonteDeDados} fonte
 * @param {{ verificarManifesto?: boolean }} [opcoes]
 * @returns {Promise<Dados>}
 */
export async function carregarDados(fonte, { verificarManifesto = true } = {}) {
  const verificar = verificarManifesto && typeof fonte.lerBytes === 'function';
  const manifesto = verificar ? await lerArquivo(fonte, ARQUIVO_MANIFESTO) : null;
  const entradas = new Map((manifesto?.arquivos ?? []).map((entrada) => [entrada.arquivo, entrada]));
  const tabelas = {};
  for (const tabela of Object.keys(COLUNAS_ESPERADAS)) {
    const arquivo = nomeDoArquivo(tabela);
    const conteudo = await lerArquivo(fonte, arquivo);
    tabelas[tabela] = converterTabela(tabela, conteudo);
    if (verificar) {
      await verificarArquivo(fonte, entradas.get(arquivo), arquivo, conteudo);
    }
  }
  Object.freeze(tabelas);
  return Object.freeze({
    versaoConjuntoDados: manifesto?.versaoConjuntoDados ?? null,
    manifestoVerificado: verificar,
    tabelas,
    indices: construirIndices(tabelas),
    aliquotas: await carregarAliquotas(fonte),
    impostoSeletivo: await carregarImpostoSeletivo(fonte),
    aliquotaFixa: await carregarAliquotaFixa(fonte),
    monofasia: await carregarMonofasia(fonte),
  });
}
