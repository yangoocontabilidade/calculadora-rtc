import { criarErro } from '../erros/index.js';
import { AVISOS_DE_DADOS_SIMULADOS } from '../operacao/aviso-dados-simulados.js';
import { nomenclaturaPorAnexos } from '../operacao/documento-fiscal.js';
import { normalizarSigla, resolverSiglaDfe } from '../dados/siglas-dfe.js';
import { Decimal } from '../numerico/index.js';

/*
 * Serviço de dados abertos: cada função corresponde a uma consulta do original e devolve o objeto
 * da resposta com os campos na ordem em que o original os escreve. Campos nulos ficam
 * indefinidos, para que a escrita do JSON os omita; os booleanos estão sempre presentes.
 */

const ID_IS = 1;
const ID_CBS = 2;
const ID_IBS_UF = 3;
const ID_IBS_MUN = 4;
const CONJUNTO_CBS_IBS = 'CBS e IBS';
const SIGLAS_COM_IMPOSTO_SELETIVO = new Set(['NFE', 'NFCE']);
const SIGLAS_COM_NCM_OPCIONAL = new Set(['NFE', 'NFCE']);

const semNulo = (valor) => (valor === null ? undefined : valor);
const verdadeiro = (indicador) => indicador === true;
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Data de atualização como o original a lê: só texto em formato de data vira data. */
function dataDeAtualizacao(valor) {
  if (typeof valor !== 'string' || !DATA_ISO.test(valor)) return undefined;
  const [ano, mes, dia] = valor.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia ? valor : undefined;
}

/** Parâmetro inválido é erro de entrada (400); na calculadora oficial esses casos respondem erro interno. */
const erroValidacao = (mensagem) => criarErro('CampoInvalidoException', { mensagem });

/**
 * Serviço com as consultas de dados abertos do controlador oficial, uma função por rota.
 *
 * @param {object} dados repositório criado por `criarRepositorio`
 */
export function criarServicoDeDadosAbertos(dados) {
  /** Sigla do DF-e no conjunto conhecido; desconhecida é erro de sigla inválida. */
  function siglaConhecida(sigla) {
    const resolvida = resolverSiglaDfe(sigla);
    if (resolvida === null) throw criarErro('SiglaDFeNaoEncontradaException', { sigla });
    return resolvida.chave;
  }

  const tiposDfe = (idClassificacao, data) =>
    dados.listarTiposDfeDaClassificacao(idClassificacao, data).map((tipo) => ({
      tipo: semNulo(tipo.tipo),
      sigla: semNulo(tipo.sigla),
      descricao: semNulo(tipo.descricao),
    }));

  function classificacaoBasica({ ct, st, tt }, data) {
    return {
      codigo: semNulo(ct.codigo),
      descricao: semNulo(ct.descricao),
      tipoAliquota: semNulo(ct.tipoAliquota),
      nomenclatura: semNulo(ct.nomenclatura),
      descricaoTratamentoTributario: semNulo(tt.descricao),
      incompativelComSuspensao: verdadeiro(tt.inIncompativelComSuspensao),
      exigeGrupoDesoneracao: verdadeiro(tt.inExigeGrupoDesoneracao),
      possuiPercentualReducao: verdadeiro(st.indGred),
      indicaApropriacaoCreditoAdquirenteCbs: false,
      indicaApropriacaoCreditoAdquirenteIbs: false,
      indicaCreditoPresumidoFornecedor: false,
      indicaCreditoPresumidoAdquirente: false,
      tiposDfeClassificacao: tiposDfe(ct.id, data),
    };
  }

  const comData = (saida, dataAtualizacao) => ({ ...saida, dataAtualizacao });

  function classificacaoCbsIbs(linha, data, { comTipoReceita }) {
    const { ct } = linha;
    const basica = classificacaoBasica(linha, data);
    const { tiposDfeClassificacao, ...antes } = basica;
    return {
      ...antes,
      indicaApropriacaoCreditoAdquirenteCbs: verdadeiro(ct.inApropriacaoCreditosAdquirentesCbs),
      indicaApropriacaoCreditoAdquirenteIbs: verdadeiro(ct.inApropriacaoCreditosAdquirentesIbs),
      indicaCreditoPresumidoFornecedor: verdadeiro(ct.inCreditoPresumidoFornecedor),
      indicaCreditoPresumidoAdquirente: verdadeiro(ct.inCreditoPresumidoAdquirente),
      creditoOperacaoAntecedente: semNulo(ct.creditoOperacaoAntecedente),
      percentualReducaoCbs: semNulo(linha.reducaoCbs?.valor ?? null),
      percentualReducaoIbsUf: semNulo(linha.reducaoIbsUf?.valor ?? null),
      percentualReducaoIbsMun: semNulo(linha.reducaoIbsMun?.valor ?? null),
      tipoReceitaBrutaSimplesNacional: comTipoReceita ? semNulo(ct.tprbsn) : undefined,
      tiposDfeClassificacao,
      dataAtualizacao: dataDeAtualizacao(ct.dataAtualizacao),
    };
  }

  /**
   * Classificação com a data de atualização. Nas consultas de Imposto Seletivo a calculadora
   * oficial lê a data de uma coluna 0/1, e ela sai sempre vazia; aqui sai a data da classificação.
   */
  const classificacaoSimples = (linha, data) => comData(classificacaoBasica(linha, data), dataDeAtualizacao(linha.ct.dataAtualizacao));

  function agruparCsts(linhas) {
    const porCodigo = new Map();
    for (const { st, ct } of linhas) {
      if (!porCodigo.has(st.codigo)) {
        porCodigo.set(st.codigo, { id: semNulo(st.id), codigo: semNulo(st.codigo), descricao: semNulo(st.descricao), classificacoesTributarias: [] });
      }
      porCodigo.get(st.codigo).classificacoesTributarias.push({ codigo: semNulo(ct.codigo), descricao: semNulo(ct.descricao) });
    }
    return [...porCodigo.values()];
  }

  function validarCodigoNumerico(valor, rotulo) {
    if (valor === null || valor === undefined) throw erroValidacao(`O campo ${rotulo} é obrigatório.`);
    if (!/^[0-9]+$/.test(valor)) throw erroValidacao(`O campo ${rotulo} deve conter somente dígitos.`);
  }

  const listarNbs = (data) => dados.listarNbsVigentes(data).map(({ codigo, descricao }) => ({ codigo: semNulo(codigo), descricao: semNulo(descricao) }));

  return {
    consultarUfs: () => dados.listarUfs().map(({ sigla, nome, codigo }) => ({ sigla, nome, codigo })),

    consultarMunicipiosPorSiglaUf: (siglaUf) => dados.listarMunicipiosPorUf(siglaUf).map(({ codigo, nome }) => ({ codigo, nome })),

    consultarSituacoesTributarias: (idTributo, data) =>
      dados.listarSituacoesPorTributo(idTributo, data).map(({ id, codigo, descricao }) => ({ id, codigo, descricao })),

    consultarClassificacoesPorIdSituacao: (idSituacao, data) =>
      dados.listarTratamentosPorSituacao(idSituacao, data).map((linha) => classificacaoSimples(linha, data)),

    consultarClassificacoesPorCst: (cst, siglasDeTributo, data) =>
      dados.listarTratamentosPorCst(cst, siglasDeTributo, data).map((linha) => classificacaoSimples(linha, data)),

    consultarClassificacoesCbsIbs: (data) =>
      dados.listarTratamentosCbsIbs(null, data).map((linha) => classificacaoCbsIbs(linha, data, { comTipoReceita: false })),

    consultarClassificacoesCbsIbsPorAtores(data, fornecedor, adquirente, siglaDfe) {
      const classificacoes = this.consultarClassificacoesCbsIbs(data);
      if (fornecedor === null && adquirente === null && siglaDfe === null) return classificacoes;
      const sigla = siglaDfe === null ? null : normalizarSigla(siglaDfe);
      const admitidos = new Set(dados.listarCodigosClassificacoesPorAtores(data, fornecedor, adquirente, sigla));
      return classificacoes.filter(({ codigo }) => admitidos.has(codigo));
    },

    consultarClassificacaoCbsIbsPorCodigo(cClassTrib, data) {
      const [linha] = dados.listarTratamentosCbsIbs(cClassTrib, data);
      if (linha === undefined) throw criarErro('ClassificacaoTributariaNaoEncontradaException', { codigo: cClassTrib, data, tributo: CONJUNTO_CBS_IBS });
      return classificacaoCbsIbs(linha, data, { comTipoReceita: true });
    },

    consultarClassificacaoIsPorCodigo(cClassTrib, data) {
      const [linha] = dados.listarTratamentosImpostoSeletivo(cClassTrib, data);
      if (linha === undefined) throw criarErro('ClassificacaoTributariaNaoEncontradaException', { codigo: cClassTrib, data, tributo: 'IS' });
      return classificacaoSimples(linha, data);
    },

    consultarClassificacoesImpostoSeletivo: (data) =>
      dados.listarTratamentosImpostoSeletivo(null, data).map((linha) => classificacaoSimples(linha, data)),

    consultarNcm(ncm, data) {
      validarCodigoNumerico(ncm, 'NCM');
      if (!dados.existeNcm(ncm, data)) throw criarErro('NcmNaoEncontradaException', { ncm, data });
      const adValorem = dados.buscarAliquotaAdValoremProduto(ncm, ID_IS, data);
      const adRem = dados.buscarAliquotaAdRemProduto(ncm, ID_IS, data);
      const descricao = (limite) => semNulo(dados.buscarDescricaoNcm(ncm, limite, data));
      return {
        tributadoPeloImpostoSeletivo: adValorem !== null || adRem !== null,
        temAliquotaAdValorem: adValorem !== null,
        temAliquotaAdRem: adRem !== null,
        aliquotaAdValorem: semNulo(adValorem?.valor ?? null),
        aliquotaAdRem: semNulo(adRem?.valor ?? null),
        capitulo: descricao(2),
        posicao: descricao(4),
        subposicao: descricao(6),
        item: descricao(7),
        subitem: descricao(8),
        unidade: semNulo(adRem?.unidadeMedida ?? null),
      };
    },

    consultarNbs(nbs, data) {
      validarCodigoNumerico(nbs, 'NBS');
      if (!dados.existeNbs(nbs, data)) throw criarErro('NbsNaoEncontradaException', { nbs, data });
      const adValorem = dados.buscarAliquotaAdValoremServico(nbs, ID_IS, null, data);
      const descricao = (limite) => semNulo(dados.buscarDescricaoNbs(nbs, limite, data));
      return {
        tributadoPeloImpostoSeletivo: adValorem !== null,
        temAliquotaAdValorem: adValorem !== null,
        aliquotaAdValorem: semNulo(adValorem?.valor ?? null),
        capitulo: descricao(5),
        posicao: descricao(6),
        subposicao1: descricao(7),
        subposicao2: descricao(8),
        item: descricao(9),
      };
    },

    listarNbs,

    consultarFundamentacoesLegais(data) {
      const saidas = [];
      for (const { ct, st, fundamentacao } of dados.listarFundamentacoes(data)) {
        const idTributo = dados.buscarTributoDaSituacao(st.id, data);
        if (idTributo === ID_IS) continue;
        saidas.push({
          codigoClassificacaoTributaria: semNulo(ct.codigo),
          descricaoClassificacaoTributaria: semNulo(ct.descricao),
          codigoSituacaoTributaria: semNulo(st.codigo),
          descricaoSituacaoTributaria: semNulo(st.descricao),
          conjuntoTributo: CONJUNTO_CBS_IBS,
          texto: semNulo(fundamentacao.texto),
          textoCurto: semNulo(fundamentacao.textoCurto),
          referenciaNormativa: semNulo(fundamentacao.referenciaNormativa),
        });
      }
      return saidas;
    },

    consultarAliquota(idTributo, codigoUf, codigoMunicipio, data) {
      const aliquota = dados.buscarAliquotaPadrao(idTributo, codigoUf, codigoMunicipio, data);
      return {
        aliquotaReferencia: semNulo(aliquota.valorReferencia),
        aliquotaPropria: semNulo(aliquota.valorPadrao),
        formaAplicacao: semNulo(aliquota.formaAplicacao),
      };
    },

    consultarValidadeDfe(siglaDfe, cClassTrib, data) {
      const linha = dados.buscarValidadeDfe(cClassTrib, data);
      if (linha === null) throw criarErro('ClassificacaoTributariaNaoEncontradaException', { codigo: cClassTrib, data, tributo: siglaDfe });
      const tipos = tiposDfe(linha.ct.id, data);
      const chave = siglaConhecida(siglaDfe);
      return {
        siglaDfeInformado: semNulo(siglaDfe),
        validoParaSiglaDfeInformado: tipos.some(({ sigla }) => normalizarSigla(sigla ?? null) === chave),
        nomenclatura: semNulo(linha.ct.nomenclatura),
        exigeGrupoTributacaoRegular: verdadeiro(linha.tt.inExigeGrupoDesoneracao),
        permiteDiferimento: verdadeiro(linha.st.indGdif),
        possibilidadeCreditoPresumido: verdadeiro(linha.ct.indGcredpresoper),
        exigeGrupoIbsCbs: verdadeiro(linha.st.indGibscbs),
      };
    },

    consultarCstsComClassificacoesCbsIbs(siglaDfe, data) {
      const vazia = siglaDfe === null || siglaDfe.trim() === '';
      return agruparCsts(dados.listarCstsComClassificacoes('CBS_IBS', vazia ? null : siglaConhecida(siglaDfe), data));
    },

    consultarCstsComClassificacoesIs(siglaDfe, data) {
      if (siglaDfe !== null && siglaDfe.trim() !== '' && !SIGLAS_COM_IMPOSTO_SELETIVO.has(siglaConhecida(siglaDfe))) return [];
      return agruparCsts(dados.listarCstsComClassificacoes('IS', null, data));
    },

    consultarRedutoresCompraGovernamental: () =>
      dados.listarRedutoresCompraGovernamental().map(({ valor, inicioVigencia, fimVigencia }) => ({
        valor: semNulo(valor),
        inicioVigencia: semNulo(inicioVigencia),
        fimVigencia: semNulo(fimVigencia),
      })),

    consultarTransferenciasCbs: () =>
      dados.listarTransferenciasCbs().map(({ valor, inicioVigencia, fimVigencia }) => ({
        valor: semNulo(valor),
        inicioVigencia: semNulo(inicioVigencia),
        fimVigencia: semNulo(fimVigencia),
      })),

    /** Valores fixos no código do original, sem tabela de dados. */
    consultarTransferenciasIbs: () => [
      { valor: Decimal.ZERO, inicioVigencia: '2026-01-01', fimVigencia: '2026-12-31' },
      { valor: Decimal.de(100n), inicioVigencia: '2027-01-01', fimVigencia: undefined },
    ],

    listarNbsAplicaveisPorClassificacao(cClassTrib, data) {
      const classificacao = dados.buscarClassificacaoTributariaCbsIbs(cClassTrib, data);
      if (!(classificacao.nomenclatura ?? '').includes('NBS')) return [];
      if (!dados.existeVinculoNbsParaClassificacao(classificacao.id)) return listarNbs(data);
      return dados
        .listarNbsAplicaveisPorClassificacao(classificacao.id, data)
        .map(({ codigo, descricao }) => ({ codigo: semNulo(codigo), descricao: semNulo(descricao) }));
    },

    listarClassificacoesPorNbs(nbs, data) {
      if (!dados.existeNbs(nbs, data)) throw criarErro('NbsNaoEncontradaException', { nbs, data });
      return [...dados.listarCodigosClassificacoesVinculadasPorNbs(nbs, data), ...dados.listarCodigosClassificacoesServicoSemVinculoNbs(data)];
    },

    validarNbsAplicavel(cClassTrib, nbs, data) {
      validarCodigoNumerico(nbs, 'NBS');
      if (nbs.length !== 9) throw erroValidacao('O campo NBS deve ter exatamente 9 dígitos.');
      const classificacao = dados.buscarClassificacaoTributariaCbsIbs(cClassTrib, data);
      return { cClassTrib, nbs, dataOcorrenciaFatoGerador: data, valido: aplicavel(() => dados.validarNbsAplicavel(nbs, classificacao.id, cClassTrib, data, CONJUNTO_CBS_IBS), 'NbsNaoVinculadaException') };
    },

    validarNcmAplicavel(cClassTrib, ncm, data) {
      validarCodigoNumerico(ncm, 'NCM');
      if (ncm.length !== 8) throw erroValidacao('O campo NCM deve ter exatamente 8 dígitos.');
      const classificacao = dados.buscarClassificacaoTributariaCbsIbs(cClassTrib, data);
      return { cClassTrib, ncm, dataOcorrenciaFatoGerador: data, valido: aplicavel(() => dados.validarNcmAplicavel(ncm, classificacao.id, cClassTrib, data, CONJUNTO_CBS_IBS), 'NcmNaoVinculadaException') };
    },

    consultarTiposDfeAgrupados(data) {
      const grupos = new Map();
      for (const { grupo, tipo } of dados.listarTiposDfeAgrupados(data)) {
        if (!grupos.has(grupo.id)) grupos.set(grupo.id, { id: String(grupo.id), titulo: semNulo(grupo.descricao), ordem: undefined, tipos: [] });
        const saida = grupos.get(grupo.id);
        saida.tipos.push({
          codigo: normalizarSigla(tipo.sigla),
          titulo: semNulo(tipo.descricao),
          modelo: tipo.tipo === null ? undefined : String(Math.trunc(tipo.tipo)),
          ordem: saida.tipos.length + 1,
        });
      }
      return [...grupos.values()].map((grupo, indice) => ({ ...grupo, ordem: indice + 1 }));
    },

    consultarNomenclatura(siglaDfe, cClassTrib, data) {
      const classificacao = dados.buscarClassificacaoTributariaCbsIbs(cClassTrib, data);
      const tipos = dados.listarTiposDfeDaClassificacao(classificacao.id, data);
      const chave = siglaConhecida(siglaDfe);
      const compativel = tipos.some((tipo) => normalizarSigla(tipo.sigla) === chave);
      const nomenclatura = compativel
        ? nomenclaturaPorAnexos(chave, cClassTrib, dados.classificacaoTemNcmAplicavel(classificacao.id, data), dados.classificacaoTemNbsAplicavel(classificacao.id, data))
        : 'SEM';
      const sem = nomenclatura === 'SEM';
      return {
        siglaDfe,
        cClassTrib,
        data,
        nomenclatura,
        obrigatorio: !sem,
        ncmOpcional: sem && SIGLAS_COM_NCM_OPCIONAL.has(chave),
        nbsOpcional: sem && chave === 'NFSE',
      };
    },

    consultarAtoresAgrupados(data, papel) {
      const grupos = new Map();
      for (const { grupo, ator } of dados.listarAtoresAgrupados(data, papel)) {
        if (!grupos.has(grupo.id)) grupos.set(grupo.id, { id: grupo.id, descricao: semNulo(grupo.descricao), ordem: grupo.ordem, atores: [] });
        grupos.get(grupo.id).atores.push({ id: ator.id, descricao: semNulo(ator.descricao), ordem: ator.ordem });
      }
      return [...grupos.values()];
    },

    consultarNcmsVigentes: (data) => dados.listarNcmsVigentes(data).map(({ codigo, descricao }) => ({ ncm: codigo, descricao: semNulo(descricao) })),

    /**
     * Versão da aplicação e da base. A versão e o ambiente da aplicação vêm de quem usa o motor;
     * a da base é a última registrada nos dados. A data guardada com hora é lida só pela parte da
     * data, como faz o driver do original com o formato `yyyy-MM-dd`.
     * @param {{ versaoAplicacao?: string | null, perfis?: string[] }} [aplicacao]
     */
    consultarVersao({ versaoAplicacao = null, perfis = [] } = {}) {
      const base = dados.buscarUltimaVersaoDaBase();
      const marcador = versaoAplicacao === null ? -1 : versaoAplicacao.indexOf('-SNAPSHOT-');
      const versaoApp =
        marcador >= 0 && marcador + '-SNAPSHOT-'.length < versaoAplicacao.length ? versaoAplicacao.slice(marcador + 1) : versaoAplicacao;
      const ambiente = perfis.length > 0 ? perfis.join(',') : 'default';
      return {
        versaoApp: semNulo(versaoApp),
        descricaoVersaoApp: semNulo(versaoAplicacao),
        versaoDb: semNulo(base.versaoBaseDado),
        descricaoVersaoDb: semNulo(base.descricao),
        dataVersaoDb: semNulo(dataDeAtualizacao(String(base.data ?? '').slice(0, 10)) ?? null),
        ambiente: ambiente === 'local' ? 'online' : ambiente,
      };
    },

    /** Aviso de dados simulados das consultas que o enviam: caso geral a partir de 2027. */
    avisoPorData: (data) => (data < '2027-01-01' ? null : AVISOS_DE_DADOS_SIMULADOS.CASO_GERAL),
  };

  function aplicavel(validar, excecaoDeNaoVinculado) {
    try {
      return validar() === true;
    } catch (erro) {
      if (erro?.excecao === excecaoDeNaoVinculado) return false;
      throw erro;
    }
  }
}

export { ID_CBS, ID_IBS_MUN, ID_IBS_UF, ID_IS };
