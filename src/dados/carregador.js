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

/** Arquivos de alíquotas: opcionais, fora do manifesto. */
const ARQUIVOS_OPCIONAIS = Object.freeze([
  ARQUIVO_ALIQUOTAS_GERAIS,
  ARQUIVO_ALIQUOTAS_PROPRIAS,
  ARQUIVO_IMPOSTO_SELETIVO,
  ARQUIVO_ALIQUOTA_FIXA,
  ARQUIVO_MONOFASIA,
]);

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

const mensagemDe = (causa) => (causa instanceof Error ? causa.message : String(causa));

const erroDeLeitura = (arquivo, causa) => new ErroCarregamentoDeDados(`Não foi possível ler ${arquivo}: ${mensagemDe(causa)}`);

/**
 * Falha na leitura de arquivo opcional: a ausência vale como arquivo inexistente, mas JSON
 * inválido interrompe a carga, para que um erro de edição não desligue as alíquotas em silêncio.
 */
function ausenteOuErro(arquivo, causa) {
  if (causa instanceof SyntaxError) throw new ErroCarregamentoDeDados(`${arquivo}: JSON inválido: ${causa.message}`);
  return null;
}

/** Monta o resolvedor de um arquivo opcional; uma estrutura inválida interrompe a carga com o nome do arquivo. */
function montar(arquivo, criar) {
  try {
    return criar();
  } catch (causa) {
    const mensagem = mensagemDe(causa);
    throw new ErroCarregamentoDeDados(/^[\w-]+\.json: /.test(mensagem) ? mensagem : `${arquivo}: ${mensagem}`);
  }
}

/**
 * Resolvedores dos arquivos de alíquotas. Sem um arquivo, o recurso correspondente fica desligado:
 * sem as alíquotas gerais, as nominais voltam a ser exigidas a partir de 2027, como na calculadora
 * oficial, e os regimes de alíquota fixa ficam sem cálculo (CAL-007); sem o Imposto Seletivo
 * automático, a alíquota é exigida na entrada; sem a tabela dos combustíveis, todas as alíquotas
 * da monofasia devem ser informadas.
 *
 * @param {Record<string, unknown>} opcionais conteúdo de cada arquivo, ou nulo se ausente
 */
function montarResolvedores(opcionais) {
  const tabela = (arquivo) => opcionais[arquivo] ?? null;
  const gerais = tabela(ARQUIVO_ALIQUOTAS_GERAIS);
  const resolvedor = (arquivo, criar) => (tabela(arquivo) === null ? null : montar(arquivo, () => criar(tabela(arquivo))));
  return {
    aliquotas:
      gerais === null
        ? null
        : montar(ARQUIVO_ALIQUOTAS_GERAIS, () => criarResolvedorDeAliquotas(gerais, tabela(ARQUIVO_ALIQUOTAS_PROPRIAS) ?? [])),
    impostoSeletivo: resolvedor(ARQUIVO_IMPOSTO_SELETIVO, criarResolvedorDoImpostoSeletivo),
    aliquotaFixa: resolvedor(ARQUIVO_ALIQUOTA_FIXA, criarResolvedorDeAliquotaFixa),
    monofasia: resolvedor(ARQUIVO_MONOFASIA, criarResolvedorDaMonofasia),
  };
}

/** Parte comum às cargas assíncrona e síncrona, depois de lidos os arquivos. */
function montarDados({ manifesto, verificado, tabelas, opcionais }) {
  Object.freeze(tabelas);
  return Object.freeze({
    versaoConjuntoDados: manifesto?.versaoConjuntoDados ?? null,
    manifestoVerificado: verificado,
    tabelas,
    indices: construirIndices(tabelas),
    ...montarResolvedores(opcionais),
  });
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
  const ler = async (arquivo) => {
    try {
      return await fonte.ler(arquivo);
    } catch (causa) {
      throw erroDeLeitura(arquivo, causa);
    }
  };
  const verificado = verificarManifesto && typeof fonte.lerBytes === 'function';
  const manifesto = verificado ? await ler(ARQUIVO_MANIFESTO) : null;
  const entradas = new Map((manifesto?.arquivos ?? []).map((entrada) => [entrada.arquivo, entrada]));
  const tabelas = {};
  for (const tabela of Object.keys(COLUNAS_ESPERADAS)) {
    const arquivo = nomeDoArquivo(tabela);
    const conteudo = await ler(arquivo);
    tabelas[tabela] = converterTabela(tabela, conteudo);
    if (verificado) await verificarArquivo(fonte, entradas.get(arquivo), arquivo, conteudo);
  }
  const opcionais = {};
  for (const arquivo of ARQUIVOS_OPCIONAIS) {
    try {
      opcionais[arquivo] = await fonte.ler(arquivo);
    } catch (causa) {
      opcionais[arquivo] = ausenteOuErro(arquivo, causa);
    }
  }
  return montarDados({ manifesto, verificado, tabelas, opcionais });
}

/**
 * Carga síncrona, sem conferência do manifesto, para a leitura automática dos dados que
 * acompanham o pacote. As regras de estrutura e de arquivos opcionais são as de `carregarDados`.
 *
 * @param {(nomeDoArquivo: string) => unknown} ler devolve o JSON do arquivo; falha se ele não existir
 * @returns {Dados}
 */
export function carregarDadosSincrono(ler) {
  const tabelas = {};
  for (const tabela of Object.keys(COLUNAS_ESPERADAS)) {
    const arquivo = nomeDoArquivo(tabela);
    let conteudo;
    try {
      conteudo = ler(arquivo);
    } catch (causa) {
      throw erroDeLeitura(arquivo, causa);
    }
    tabelas[tabela] = converterTabela(tabela, conteudo);
  }
  const opcionais = {};
  for (const arquivo of ARQUIVOS_OPCIONAIS) {
    try {
      opcionais[arquivo] = ler(arquivo);
    } catch (causa) {
      opcionais[arquivo] = ausenteOuErro(arquivo, causa);
    }
  }
  return montarDados({ manifesto: null, verificado: false, tabelas, opcionais });
}
