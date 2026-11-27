import { exigirData, vigente } from './selecao.js';
import { normalizarSigla } from './siglas-dfe.js';

/*
 * Consultas próprias dos dados abertos. Reproduzem as consultas SQL do original: cada junção
 * vira um laço sobre as linhas ligadas, na ordem das tabelas, e a ordenação declarada é aplicada
 * de forma estável. Onde o SQL não ordena, vale a ordem das tabelas.
 */

const IS = 1;
const CBS = 2;
const IBS_UF = 3;
const IBS_MUN = 4;

const porCodigo = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const ordenarEstavel = (linhas, ...chaves) =>
  [...linhas].sort((a, b) => {
    for (const chave of chaves) {
      const ordem = porCodigo(chave(a), chave(b));
      if (ordem !== 0) return ordem;
    }
    return 0;
  });

/** Linhas distintas pela tupla de valores, mantendo a primeira ocorrência. */
function distintas(linhas, tupla) {
  const vistas = new Set();
  return linhas.filter((linha) => {
    const chave = JSON.stringify(tupla(linha));
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}

/**
 * Consultas usadas pelas rotas de dados abertos, sobre as tabelas e os índices carregados.
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarConsultasDeDadosAbertos({ tabelas, indices }) {
  const classificacao = (id) => indices.classificacoesPorId.get(id);
  const situacao = (id) => indices.situacoesPorId.get(id);
  const tratamento = (id) => indices.tratamentosPorId.get(id);
  const tiposDfePorId = new Map(tabelas.tipo_dfe.map((tipo) => [tipo.id, tipo]));
  const vinculosDeTributo = (idSituacao) => indices.vinculosDeTributoPorSituacao.get(idSituacao) ?? [];
  const percentuais = (idClassificacao, idTributo, data) =>
    (indices.percentuaisDeReducao.get(`${idClassificacao}:${idTributo}`) ?? []).filter((p) => vigente(p, data));
  const ouNulo = (lista) => (lista.length > 0 ? lista : [null]);

  /** Junção comum: vínculo de tratamento, classificação, situação e tratamento tributário. */
  function* tratamentosVigentes(data, { situacaoVigente }) {
    for (const vinculo of tabelas.tratamento_classificacao) {
      if (!vigente(vinculo, data)) continue;
      const ct = classificacao(vinculo.classificacaoId);
      if (!ct || !vigente(ct, data)) continue;
      const st = situacao(ct.situacaoId);
      if (!st || (situacaoVigente && !vigente(st, data))) continue;
      const tt = tratamento(vinculo.tratamentoId);
      if (!tt || !vigente(tt, data)) continue;
      yield { ct, st, tt };
    }
  }

  const tributoVigente = (st, idTributo, data) =>
    vinculosDeTributo(st.id).filter((v) => v.tributoId === idTributo && vigente(v, data));

  return {
    /** Situações vinculadas ao tributo na data, na ordem da tabela de vínculos. */
    listarSituacoesPorTributo(idTributo, data) {
      exigirData(data);
      return tabelas.tributo_situacao_tributaria
        .filter((v) => v.tributoId === idTributo && vigente(v, data))
        .map((v) => situacao(v.situacaoId))
        .filter(Boolean);
    },

    /** Classificações da situação (consulta obsoleta por id), por código. */
    listarTratamentosPorSituacao(idSituacao, data) {
      exigirData(data);
      const linhas = [];
      for (const linha of tratamentosVigentes(data, { situacaoVigente: true })) {
        if (linha.ct.situacaoId === idSituacao) linhas.push(linha);
      }
      return ordenarEstavel(linhas, ({ ct }) => ct.codigo);
    },

    /**
     * Classificações de CBS e IBS com os percentuais de redução vigentes de cada tributo. A
     * vigência da situação não é testada, como no original.
     */
    listarTratamentosCbsIbs(codigo, data) {
      exigirData(data);
      const linhas = [];
      for (const linha of tratamentosVigentes(data, { situacaoVigente: false })) {
        if (codigo !== null && linha.ct.codigo !== codigo) continue;
        for (const _vinculo of tributoVigente(linha.st, CBS, data)) {
          for (const reducaoCbs of ouNulo(percentuais(linha.ct.id, CBS, data))) {
            for (const reducaoIbsUf of ouNulo(percentuais(linha.ct.id, IBS_UF, data))) {
              for (const reducaoIbsMun of ouNulo(percentuais(linha.ct.id, IBS_MUN, data))) {
                linhas.push({ ...linha, reducaoCbs, reducaoIbsUf, reducaoIbsMun });
              }
            }
          }
        }
      }
      return ordenarEstavel(linhas, ({ ct }) => ct.codigo);
    },

    /** Classificações do Imposto Seletivo, por código. */
    listarTratamentosImpostoSeletivo(codigo, data) {
      exigirData(data);
      const linhas = [];
      for (const linha of tratamentosVigentes(data, { situacaoVigente: true })) {
        if (codigo !== null && linha.ct.codigo !== codigo) continue;
        for (const _vinculo of tributoVigente(linha.st, IS, data)) linhas.push(linha);
      }
      return ordenarEstavel(linhas, ({ ct }) => ct.codigo);
    },

    /** Classificações do CST cuja situação tem vínculo vigente com tributo de uma das siglas. */
    listarTratamentosPorCst(cst, siglasDeTributo, data) {
      exigirData(data);
      const temTributo = (st) =>
        vinculosDeTributo(st.id).some((v) => {
          const tributo = indices.tributosPorId.get(v.tributoId);
          return tributo && siglasDeTributo.includes(tributo.sigla) && vigente(v, data) && vigente(tributo, data);
        });
      const linhas = [];
      for (const linha of tratamentosVigentes(data, { situacaoVigente: true })) {
        if (linha.st.codigo === cst && temTributo(linha.st)) linhas.push(linha);
      }
      return ordenarEstavel(linhas, ({ ct }) => ct.codigo);
    },

    /** Primeira linha de validade do DF-e da classificação de CBS e IBS, ou nulo. */
    buscarValidadeDfe(codigo, data) {
      exigirData(data);
      for (const linha of tratamentosVigentes(data, { situacaoVigente: true })) {
        if (linha.ct.codigo === codigo && tributoVigente(linha.st, CBS, data).length > 0) return linha;
      }
      return null;
    },

    /** Tipos de DF-e vinculados à classificação na data, na ordem da tabela de vínculos. */
    listarTiposDfeDaClassificacao(idClassificacao, data) {
      exigirData(data);
      return (indices.vinculosDfeDaClassificacao.get(idClassificacao) ?? [])
        .filter((vinculo) => vigente(vinculo, data))
        .map((vinculo) => tiposDfePorId.get(vinculo.tipoDfeId))
        .filter(Boolean);
    },

    /**
     * Situações e classificações distintas para as listagens aninhadas. Sem sigla de DF-e, todas
     * as classificações das situações com o tributo; com sigla, só as vinculadas ao DF-e.
     * @param {'CBS_IBS' | 'IS'} conjunto
     * @param {string | null} siglaNormalizada
     */
    listarCstsComClassificacoes(conjunto, siglaNormalizada, data) {
      exigirData(data);
      const doConjunto = (v) => (conjunto === 'IS' ? v.tributoId === IS : v.tributoId !== IS) && vigente(v, data);
      const linhas = [];
      const incluir = (ct) => {
        const st = situacao(ct.situacaoId);
        if (!st) return;
        for (const _vinculo of vinculosDeTributo(st.id).filter(doConjunto)) linhas.push({ st, ct });
      };
      if (siglaNormalizada === null) {
        tabelas.classificacao_tributaria.forEach(incluir);
      } else {
        for (const vinculo of tabelas.tipo_dfe_classificacao) {
          const tipo = tiposDfePorId.get(vinculo.tipoDfeId);
          const ct = classificacao(vinculo.classificacaoId);
          if (tipo && ct && normalizarSigla(tipo.sigla) === siglaNormalizada && vigente(vinculo, data)) incluir(ct);
        }
      }
      const unicas = distintas(linhas, ({ st, ct }) => [st.id, st.codigo, st.descricao, ct.codigo, ct.descricao]);
      return ordenarEstavel(unicas, ({ st }) => st.codigo, ({ ct }) => ct.codigo);
    },

    /** Tipos de DF-e vigentes com seu grupo, por grupo e por tipo. */
    listarTiposDfeAgrupados(data) {
      exigirData(data);
      const grupos = new Map(tabelas.grupo_dfe.map((grupo) => [grupo.id, grupo]));
      const linhas = tabelas.tipo_dfe
        .filter((tipo) => vigente(tipo, data))
        .map((tipo) => ({ tipo, grupo: grupos.get(tipo.grupoDfeId) }))
        .filter(({ grupo }) => grupo && vigente(grupo, data));
      return [...linhas].sort((a, b) => a.grupo.id - b.grupo.id || a.tipo.id - b.tipo.id);
    },

    /** Atores vigentes com seu grupo, opcionalmente só os que têm vínculo no papel informado. */
    listarAtoresAgrupados(data, papel) {
      exigirData(data);
      const grupos = new Map(tabelas.grupo_ator.map((grupo) => [grupo.id, grupo]));
      const temPapel = (ator) =>
        tabelas.ator_classificacao.some((v) => v.atorId === ator.id && v.inPapel === papel && vigente(v, data));
      const linhas = tabelas.ator
        .filter((ator) => vigente(ator, data) && (papel === null || temPapel(ator)))
        .map((ator) => ({ ator, grupo: grupos.get(ator.grupoAtorId) }))
        .filter(({ grupo }) => grupo && vigente(grupo, data));
      return [...linhas].sort((a, b) => a.grupo.ordem - b.grupo.ordem || a.ator.ordem - b.ator.ordem);
    },

    /** Códigos das classificações vigentes admitidas para os atores e o DF-e informados. */
    listarCodigosClassificacoesPorAtores(data, fornecedor, adquirente, siglaNormalizada) {
      exigirData(data);
      const vinculos = (ct, papel) =>
        tabelas.ator_classificacao.filter((v) => v.classificacaoId === ct.id && v.inPapel === papel && vigente(v, data));
      const admite = (ct, papel, ator) => {
        if (ator === null) return true;
        const doPapel = vinculos(ct, papel);
        return doPapel.length === 0 || doPapel.some((v) => v.atorId === ator);
      };
      const temDfe = (ct) =>
        siglaNormalizada === null ||
        (indices.vinculosDfeDaClassificacao.get(ct.id) ?? []).some((vinculo) => {
          const tipo = tiposDfePorId.get(vinculo.tipoDfeId);
          return tipo && normalizarSigla(tipo.sigla) === siglaNormalizada && vigente(vinculo, data);
        });
      return tabelas.classificacao_tributaria
        .filter((ct) => vigente(ct, data) && admite(ct, 'Fornecedor', fornecedor) && admite(ct, 'Adquirente', adquirente) && temDfe(ct))
        .map((ct) => ct.codigo);
    },

    /** Fundamentações vigentes com a classificação, a situação e o texto legal, pelo código da classificação. */
    listarFundamentacoes(data) {
      exigirData(data);
      const linhas = tabelas.fundamentacao_classificacao
        .filter((fc) => vigente(fc, data))
        .map((fc) => {
          const ct = classificacao(fc.classificacaoId);
          return ct && { ct, st: situacao(ct.situacaoId), fundamentacao: indices.fundamentacoesLegaisPorId.get(fc.fundamentacaoLegalId) };
        })
        .filter(Boolean);
      return ordenarEstavel(linhas, ({ ct }) => ct.codigo);
    },
  };
}
