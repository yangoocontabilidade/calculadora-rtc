import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Decimal, arredondarInterno } from '../../../src/numerico/index.js';
import { carregarDados, criarRepositorio } from '../../../src/dados/index.js';
import { criarFonteArquivos } from '../../../src/dados/fonte-arquivos.js';
import { TRIBUTOS, calcularCbsIbs, calcularImpostoSeletivo, valorImpostoSeletivo } from '../../../src/calculo/index.js';

/*
 * Monta a entrada do cálculo a partir dos arquivos do corpus. Reproduz só o mínimo da preparação
 * do item (valores padrão, base derivada, tratamento e alíquota do Imposto Seletivo), sem as
 * validações.
 */

const PASTA_DADOS = fileURLToPath(new URL('../../../dados', import.meta.url));
const PASTA_ENTRADAS = new URL('../../corpus/entradas/', import.meta.url);
const ID_IMPOSTO_SELETIVO = TRIBUTOS.IS.codigo;
const TAMANHO_NCM_COMPLETO = 8;

let repositorioCarregado;

export async function carregarRepositorio() {
  repositorioCarregado ??= carregarDados(criarFonteArquivos(PASTA_DADOS)).then(criarRepositorio);
  return repositorioCarregado;
}

/** Lê o JSON mantendo cada número como `Decimal`, com a escala do texto original. */
export async function lerEntrada(nomeDoArquivo) {
  const texto = await readFile(new URL(nomeDoArquivo, PASTA_ENTRADAS), 'utf8');
  return JSON.parse(texto, (_chave, valor, contexto) => (typeof valor === 'number' ? Decimal.de(contexto.source) : valor));
}

function normalizarImpostoSeletivo(bruto) {
  if (!bruto) return null;
  return {
    cst: bruto.cst,
    cClassTrib: bruto.cClassTrib,
    baseCalculo: bruto.baseCalculo ?? null,
    quantidade: bruto.quantidade ?? null,
    unidade: bruto.unidade ?? null,
    impostoInformado: bruto.impostoInformado ?? null,
  };
}

function derivarBaseCalculo(item) {
  if (item.baseCalculo !== null || item.impostoSeletivo === null) return item.baseCalculo;
  const informado = item.impostoSeletivo.impostoInformado ?? Decimal.ZERO;
  return arredondarInterno(item.impostoSeletivo.baseCalculo.somar(informado));
}

export function normalizarItem(bruto) {
  const item = {
    numero: Number(bruto.numero.paraInteiro()),
    ncm: bruto.ncm ?? null,
    nbs: bruto.nbs ?? null,
    cst: bruto.cst,
    cClassTrib: bruto.cClassTrib,
    baseCalculo: bruto.baseCalculo ?? null,
    quantidade: bruto.quantidade ?? Decimal.UM,
    unidade: bruto.unidade ?? 'UN',
    impostoSeletivo: normalizarImpostoSeletivo(bruto.impostoSeletivo),
    tributacaoRegular: bruto.tributacaoRegular ?? null,
    aliquotasNominais: bruto.aliquotasNominais ?? null,
  };
  return { ...item, baseCalculo: derivarBaseCalculo(item) };
}

function tratamentoDaClassificacao(dados, classificacao, data) {
  return dados.buscarTratamentoClassificacao(classificacao.id, data);
}

/** Classificação e tratamento que calculam CBS e IBS; a suspensão calcula pela tributação regular. */
function resolverCbsIbs(dados, item, data) {
  const classificacao = dados.buscarClassificacaoTributariaCbsIbs(item.cClassTrib, data);
  const tratamento = tratamentoDaClassificacao(dados, classificacao, data);
  if (!tratamento.inExigeGrupoDesoneracao) return { tratamento, temTributacaoRegular: false };
  const regular = dados.buscarClassificacaoTributariaCbsIbs(item.tributacaoRegular.cClassTrib, data);
  return { tratamento: tratamentoDaClassificacao(dados, regular, data), temTributacaoRegular: true };
}

function aliquotaDoImpostoSeletivo(dados, item, data) {
  const nominais = item.aliquotasNominais?.impostoSeletivo ?? null;
  let aliquotaAdValorem = nominais?.adValorem ?? null;
  let aliquotaAdRem = nominais?.adRem ?? null;
  if (item.ncm?.length === TAMANHO_NCM_COMPLETO) {
    aliquotaAdValorem ??= dados.buscarAliquotaAdValoremProduto(item.ncm, ID_IMPOSTO_SELETIVO, data)?.valor ?? null;
    aliquotaAdRem ??= dados.buscarAliquotaAdRemProduto(item.ncm, ID_IMPOSTO_SELETIVO, data)?.valor ?? null;
  }
  return aliquotaAdValorem === null && aliquotaAdRem === null ? null : { aliquotaAdValorem, aliquotaAdRem };
}

function resolverImpostoSeletivo(dados, item, data) {
  if (item.impostoSeletivo === null) return null;
  const aliquotaImpostoSeletivo = aliquotaDoImpostoSeletivo(dados, item, data);
  if (aliquotaImpostoSeletivo === null) return null;
  const classificacao = dados.buscarClassificacaoTributariaImpostoSeletivo(item.impostoSeletivo.cClassTrib, data);
  return { tratamentoClassificacao: tratamentoDaClassificacao(dados, classificacao, data), aliquotaImpostoSeletivo };
}

/**
 * Calcula o item único de uma entrada do corpus, sem compra governamental.
 * @returns {Promise<{ impostoSeletivo: object | null, cbs: object | null, ibsEstadual: object | null, ibsMunicipal: object | null }>}
 */
export async function calcularEntradaDoCorpus(nomeDoArquivo) {
  const dados = await carregarRepositorio();
  const entrada = await lerEntrada(nomeDoArquivo);
  const data = entrada.dataHoraEmissao.slice(0, 10);
  const item = normalizarItem(entrada.itens[0]);
  const codigoUf = dados.buscarCodigoUf(entrada.uf);
  const codigoMunicipio = Number(entrada.municipio.paraInteiro());

  const selecaoIs = resolverImpostoSeletivo(dados, item, data);
  const impostoSeletivo = selecaoIs === null ? null : calcularImpostoSeletivo({ item, dados, ...selecaoIs });

  const { tratamento, temTributacaoRegular } = resolverCbsIbs(dados, item, data);
  const base = {
    item,
    dados,
    data,
    tratamentoClassificacao: tratamento,
    temTributacaoRegular,
    impostoSeletivoCalculado: valorImpostoSeletivo(impostoSeletivo?.saida ?? null),
    tpEnteGov: null,
    pRedutorCompraGov: dados.buscarValorRedutorCompraGovernamental(null, data),
  };
  return {
    impostoSeletivo,
    cbs: calcularCbsIbs({ ...base, tributo: TRIBUTOS.CBS, codigoUf: null, codigoMunicipio: null }),
    ibsEstadual: calcularCbsIbs({ ...base, tributo: TRIBUTOS.IBS_ESTADUAL, codigoUf, codigoMunicipio: null }),
    ibsMunicipal: calcularCbsIbs({ ...base, tributo: TRIBUTOS.IBS_MUNICIPAL, codigoUf: null, codigoMunicipio }),
  };
}
