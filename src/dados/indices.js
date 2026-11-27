import { agruparPor, criarIndicePorPrefixo } from './selecao.js';

/** @typedef {Readonly<Record<string, any>>} Linha */
/** @typedef {Readonly<Record<string, ReadonlyArray<Linha>>>} Tabelas */

const porChave = (linhas, chave) => new Map(linhas.map((linha) => [chave(linha), linha]));

const compararTexto = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const ordenarPor = (linhas, chave) => [...linhas].sort((a, b) => compararTexto(chave(a), chave(b)));

const chaveComposta = (...partes) => partes.join(':');

/** Vínculos de aplicabilidade (NCM ou NBS) agrupados por classificação, com índice por prefixo. */
function indexarAplicabilidade(vinculos, excecoes, campoDoCodigo) {
  const porClassificacao = new Map();
  for (const [classificacaoId, linhas] of agruparPor(vinculos, (v) => v.classificacaoId)) {
    porClassificacao.set(classificacaoId, {
      linhas,
      prefixos: criarIndicePorPrefixo(linhas, (v) => v[campoDoCodigo]),
    });
  }
  return { porClassificacao, excecoesPorVinculo: agruparPor(excecoes, (e) => e[`${campoDoCodigo}AplicavelId`]) };
}

/** Alíquota ligada a um código (NCM ou NBS) com exceções, para seleção pelo prefixo mais longo. */
function indexarAliquotaPorCodigo(aliquotas, excecoes, campoDoCodigo, campoDaAliquota) {
  return {
    prefixos: criarIndicePorPrefixo(aliquotas, (a) => a[campoDoCodigo]),
    excecoesPorAliquota: agruparPor(excecoes, (e) => e[campoDaAliquota]),
  };
}

function indexarAliquotas(t) {
  return {
    referenciasPorTributo: agruparPor(t.aliquota_referencia, (r) => r.tributoId),
    padroesPorReferencia: agruparPor(t.aliquota_padrao, (p) => p.aliquotaReferenciaId),
    adValoremPorId: porChave(t.aliquota_ad_valorem, (a) => a.id),
    adValoremPorTributoEClassificacao: agruparPor(t.aliquota_ad_valorem, (a) =>
      chaveComposta(a.tributoId, a.classificacaoId),
    ),
    adRemPorId: porChave(t.aliquota_ad_rem, (a) => a.id),
    unidadesDeMedidaPorId: porChave(t.unidade_medida, (u) => u.id),
    servicoAdValorem: indexarAliquotaPorCodigo(
      t.aliquota_ad_valorem_servico,
      t.excecao_ad_valorem_servico,
      'nbs',
      'aliquotaAdValoremServicoId',
    ),
    produtoAdValorem: indexarAliquotaPorCodigo(
      t.aliquota_ad_valorem_produto,
      t.excecao_ad_valorem_produto,
      'ncm',
      'aliquotaAdValoremProdutoId',
    ),
    produtoAdRem: indexarAliquotaPorCodigo(
      t.aliquota_ad_rem_produto,
      t.excecao_ad_rem_produto,
      'ncm',
      'aliquotaAdRemProdutoId',
    ),
    percentuaisDeReducao: agruparPor(t.percentual_reducao, (p) => chaveComposta(p.classificacaoId, p.tributoId)),
    redutoresPorInicio: ordenarPor(t.redutor_compra_governamental, (r) => r.inicioVigencia),
    transferenciasCbsPorInicio: ordenarPor(t.transferencia_cbs_ente_gov, (r) => r.inicioVigencia),
  };
}

function indexarClassificacoes(t) {
  return {
    classificacoesPorId: porChave(t.classificacao_tributaria, (c) => c.id),
    classificacoesPorCodigo: agruparPor(t.classificacao_tributaria, (c) => c.codigo),
    situacoesPorId: porChave(t.situacao_tributaria, (s) => s.id),
    situacoesPorCodigo: agruparPor(t.situacao_tributaria, (s) => s.codigo),
    tributosPorId: porChave(t.tributo, (x) => x.id),
    vinculosDeTributoPorSituacao: agruparPor(t.tributo_situacao_tributaria, (v) => v.situacaoId),
    tratamentosPorId: porChave(t.tratamento_tributario, (x) => x.id),
    tratamentosDaClassificacao: agruparPor(t.tratamento_classificacao, (x) => x.classificacaoId),
    fundamentacoesDaClassificacao: agruparPor(t.fundamentacao_classificacao, (x) => x.classificacaoId),
    fundamentacoesLegaisPorId: porChave(t.fundamentacao_legal, (x) => x.id),
    tiposDfePorTipo: agruparPor(t.tipo_dfe, (x) => x.tipo),
    vinculosDfeDaClassificacao: agruparPor(t.tipo_dfe_classificacao, (x) => x.classificacaoId),
  };
}

function indexarCodigos(t) {
  return {
    ncmPorCodigo: porChave(t.ncm, (n) => n.codigo),
    nbsPorCodigo: porChave(t.nbs, (n) => n.codigo),
    ncmsDeOitoDigitos: ordenarPor(
      t.ncm.filter((n) => n.codigo.length === 8),
      (n) => n.codigo,
    ),
    nbsDeNoveDigitos: ordenarPor(
      t.nbs.filter((n) => n.codigo.length === 9),
      (n) => n.codigo,
    ),
    aplicabilidadeNcm: indexarAplicabilidade(t.ncm_aplicavel, t.excecao_ncm_aplicavel, 'ncm'),
    aplicabilidadeNbs: indexarAplicabilidade(t.nbs_aplicavel, t.excecao_nbs_aplicavel, 'nbs'),
  };
}

function indexarLocalidades(t) {
  const ufsPorCodigo = porChave(t.uf, (u) => u.codigo);
  return {
    ufsPorSigla: porChave(t.uf, (u) => u.sigla),
    ufsPorCodigo,
    municipiosPorCodigo: porChave(t.municipio, (m) => m.codigo),
    municipiosPorSiglaDaUf: agruparPor(
      t.municipio.filter((m) => ufsPorCodigo.has(m.uf)),
      (m) => ufsPorCodigo.get(m.uf).sigla.toLowerCase(),
    ),
  };
}

/**
 * Constrói, uma única vez, as estruturas de consulta a partir das tabelas carregadas. Cada
 * grupo preserva a ordem de leitura da tabela, que é o desempate adotado onde o sistema oficial
 * não define ordem.
 *
 * @param {Tabelas} tabelas
 */
export function construirIndices(tabelas) {
  return Object.freeze({
    ...indexarAliquotas(tabelas),
    ...indexarClassificacoes(tabelas),
    ...indexarCodigos(tabelas),
    ...indexarLocalidades(tabelas),
    versoesDaBase: tabelas.versao_base_dado,
  });
}
