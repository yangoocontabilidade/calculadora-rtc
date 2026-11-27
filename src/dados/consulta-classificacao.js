import * as erros from './erros-de-consulta.js';
import { umOuNenhum } from './resultado-unico.js';
import { resolverSiglaDfe } from './siglas-dfe.js';
import { exigirData, vigente, vigenteComInicioAberto } from './selecao.js';

const ID_IMPOSTO_SELETIVO = 1;
const ID_CBS = 2;

const ausente = (valor) => valor === null || valor === undefined;

/**
 * Consultas de classificação tributária, tratamento, situação tributária (CST), fundamentação
 * legal, tipo de documento fiscal e versão da base.
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarConsultasDeClassificacao({ tabelas, indices }) {
  function consultarClassificacao(codigo, idTributo, data) {
    const resultados = [];
    for (const classificacao of (indices.classificacoesPorCodigo.get(codigo) ?? []).filter((c) => vigente(c, data))) {
      const situacao = indices.situacoesPorId.get(classificacao.situacaoId);
      if (!situacao || !vigente(situacao, data)) continue;
      for (const vinculo of indices.vinculosDeTributoPorSituacao.get(situacao.id) ?? []) {
        const tributo = indices.tributosPorId.get(vinculo.tributoId);
        if (tributo?.id === idTributo && vigente(vinculo, data) && vigente(tributo, data)) {
          resultados.push({
            id: classificacao.id,
            codigo: classificacao.codigo,
            nomenclatura: classificacao.nomenclatura,
            cst: situacao.codigo,
          });
        }
      }
    }
    return umOuNenhum(resultados);
  }

  function buscarClassificacao(codigo, idTributo, tipoDeTributo, data) {
    exigirData(data);
    const classificacao = consultarClassificacao(codigo, idTributo, data);
    if (classificacao === null) throw erros.classificacaoNaoEncontradaPorCodigo(codigo, tipoDeTributo, data);
    return classificacao;
  }

  /** O CST existe e está vigente na data para o tributo. */
  function existeCst(cst, idTributo, data) {
    exigirData(data);
    return (indices.situacoesPorCodigo.get(cst) ?? []).some(
      (situacao) =>
        vigente(situacao, data) &&
        (indices.vinculosDeTributoPorSituacao.get(situacao.id) ?? []).some(
          (vinculo) => vinculo.tributoId === idTributo && vigente(vinculo, data),
        ),
    );
  }

  return {
    /**
     * Classificação tributária de CBS e IBS pelo código (cClassTrib), vigente na data junto com
     * sua situação e o vínculo da situação com o tributo.
     * @returns {{ id: number, codigo: string, nomenclatura: string | null, cst: string }}
     * @throws {ErroDominio} ClassificacaoTributariaNaoEncontradaException
     */
    buscarClassificacaoTributariaCbsIbs(codigo, data) {
      return buscarClassificacao(codigo, ID_CBS, 'CBS e IBS', data);
    },

    /**
     * Classificação tributária do Imposto Seletivo pelo código.
     * @throws {ErroDominio} ClassificacaoTributariaNaoEncontradaException
     */
    buscarClassificacaoTributariaImpostoSeletivo(codigo, data) {
      return buscarClassificacao(codigo, ID_IMPOSTO_SELETIVO, 'Imposto Seletivo', data);
    },

    /**
     * Dados da classificação usados no cálculo. Não testa vigência.
     * @param {number} id
     * @throws {ErroDominio} ClassificacaoTributariaNaoEncontradaException
     */
    buscarClassificacaoTributariaParaCalculo(id) {
      const classificacao = indices.classificacoesPorId.get(id);
      const situacao = classificacao && indices.situacoesPorId.get(classificacao.situacaoId);
      if (!classificacao || !situacao) throw erros.classificacaoNaoEncontradaPorId(id);
      return {
        id: classificacao.id,
        codigo: classificacao.codigo,
        tipoAliquota: classificacao.tipoAliquota,
        inGrupoMonofasiaPadrao: classificacao.indGmonopadrao,
        inGrupoMonofasiaReten: classificacao.indGmonoreten,
        inGrupoMonofasiaRet: classificacao.indGmonoret,
        inGrupoMonofasiaDiferimento: classificacao.indGmonodif,
        inGrupoReducao: situacao.indGred,
      };
    },

    /**
     * Tratamento ligado à classificação na data. A vigência do tratamento não é testada.
     * @returns {{ tratamentoId: number, classificacaoId: number, inIncompativelComSuspensao: boolean, inExigeGrupoDesoneracao: boolean }}
     * @throws {ErroDominio} TratamentoClassificacaoNaoEncontradoException
     */
    buscarTratamentoClassificacao(idClassificacao, data) {
      exigirData(data);
      const resultados = (indices.tratamentosDaClassificacao.get(idClassificacao) ?? [])
        .filter((vinculo) => vigente(vinculo, data) && indices.tratamentosPorId.has(vinculo.tratamentoId))
        .map((vinculo) => {
          const tratamento = indices.tratamentosPorId.get(vinculo.tratamentoId);
          return {
            tratamentoId: tratamento.id,
            classificacaoId: vinculo.classificacaoId,
            inIncompativelComSuspensao: tratamento.inIncompativelComSuspensao,
            inExigeGrupoDesoneracao: tratamento.inExigeGrupoDesoneracao,
          };
        });
      const resultado = umOuNenhum(resultados);
      if (resultado === null) throw erros.tratamentoClassificacaoNaoEncontrado(idClassificacao, data);
      return resultado;
    },

    /**
     * Tratamento tributário pelo id, sem vigência. Texto vazio e nulo das expressões são
     * preservados como estão no conjunto de dados.
     * @throws {ErroDominio} TratamentoTributarioNaoEncontradoException
     */
    buscarTratamentoTributario(id) {
      const tratamento = indices.tratamentosPorId.get(id);
      if (!tratamento) throw erros.tratamentoTributarioNaoEncontrado(id);
      return tratamento;
    },

    existeCst,

    /**
     * Valida o CST para o tributo na data.
     * @throws {ErroDominio} SituacaoTributariaNaoEncontradaException
     */
    validarCst(cst, idTributo, data) {
      if (!existeCst(cst, idTributo, data)) {
        const tipoDeTributo = idTributo === ID_IMPOSTO_SELETIVO ? 'Imposto Seletivo' : 'CBS e IBS';
        throw erros.situacaoTributariaNaoEncontrada(cst, tipoDeTributo, data);
      }
    },

    /**
     * Situação tributária pelo código e tributo. Código e tributo nulos são tratados como texto
     * vazio e zero, e a primeira linha elegível na ordem das tabelas é a escolhida.
     * @returns {Readonly<Record<string, any>> | null} nulo se nenhuma situação se aplica
     */
    consultarSituacaoTributariaPorCodigo(cst, idTributo, data) {
      exigirData(data);
      for (const situacao of tabelas.situacao_tributaria) {
        if ((situacao.codigo ?? '') !== (cst ?? '') || !vigenteComInicioAberto(situacao, data)) continue;
        const elegivel = (indices.vinculosDeTributoPorSituacao.get(situacao.id) ?? []).some((vinculo) => {
          const tributo = indices.tributosPorId.get(vinculo.tributoId);
          return (
            tributo !== undefined &&
            tributo.id === (idTributo ?? 0) &&
            vigenteComInicioAberto(vinculo, data) &&
            vigenteComInicioAberto(tributo, data)
          );
        });
        if (elegivel) return situacao;
      }
      return null;
    },

    /**
     * Id do primeiro tributo vinculado à situação tributária na data.
     * @throws {ErroDominio} TributoSituacaoTributariaNaoEncontradoException
     */
    buscarTributoDaSituacao(idSituacao, data) {
      exigirData(data);
      const vinculo = (indices.vinculosDeTributoPorSituacao.get(idSituacao) ?? []).find(
        (candidato) => indices.situacoesPorId.has(candidato.situacaoId) && vigente(candidato, data),
      );
      if (vinculo === undefined) throw erros.tributoDaSituacaoNaoEncontrado(idSituacao, data);
      return vinculo.tributoId;
    },

    /**
     * Texto curto da fundamentação legal e memória de cálculo da classificação. A vigência da
     * fundamentação legal ligada não é testada.
     * @returns {{ textoCurto: string, memoriaCalculo: string | null }}
     * @throws {ErroDominio} FundamentacaoClassificacaoNaoEncontradaException
     */
    buscarFundamentacaoClassificacao(idClassificacao, data) {
      exigirData(data);
      const classificacao = indices.classificacoesPorId.get(idClassificacao);
      const resultados = (indices.fundamentacoesDaClassificacao.get(idClassificacao) ?? [])
        .filter(
          (ligacao) =>
            classificacao !== undefined &&
            vigente(ligacao, data) &&
            indices.fundamentacoesLegaisPorId.has(ligacao.fundamentacaoLegalId),
        )
        .map((ligacao) => ({
          textoCurto: indices.fundamentacoesLegaisPorId.get(ligacao.fundamentacaoLegalId).textoCurto,
          memoriaCalculo: classificacao.memoriaCalculo,
        }));
      const resultado = umOuNenhum(resultados);
      if (resultado === null) throw erros.fundamentacaoClassificacaoNaoEncontrada(idClassificacao, data);
      return resultado;
    },

    /**
     * Tipo de documento fiscal pelo código do modelo (tpDoc). Sem código devolve nulo.
     * @param {number | null} tipoDoDocumento
     * @returns {Readonly<Record<string, any>> | null}
     * @throws {ErroDominio} TipoDfeNaoEncontradoException, SiglaDFeNaoEncontradaException ou
     *   ErroFaltaImplementacaoException (NFe ABI e DERE)
     */
    buscarTipoDfePorTipo(tipoDoDocumento, data) {
      exigirData(data);
      if (ausente(tipoDoDocumento)) return null;
      const tipo = umOuNenhum((indices.tiposDfePorTipo.get(tipoDoDocumento) ?? []).filter((t) => vigente(t, data)));
      if (tipo === null) throw erros.tipoDfeNaoEncontrado(tipoDoDocumento, data);
      const sigla = resolverSiglaDfe(tipo.sigla);
      if (sigla === null) throw erros.siglaDfeInvalida(tipo.sigla);
      if (sigla.semTratamento) throw erros.tipoDfeSemTratamento(tipoDoDocumento, sigla.sigla);
      return tipo;
    },

    /** Vínculos vigentes entre a classificação e tipos de documento fiscal, sem ordem definida. */
    buscarVinculosComTipoDfe(idClassificacao, data) {
      exigirData(data);
      return (indices.vinculosDfeDaClassificacao.get(idClassificacao) ?? []).filter((v) => vigente(v, data));
    },

    /**
     * Versão mais recente da base de dados (maior id).
     * @throws {ErroDominio} IllegalStateException se a tabela está vazia
     */
    buscarUltimaVersaoDaBase() {
      const versoes = indices.versoesDaBase;
      if (versoes.length === 0) throw erros.versaoDaBaseNaoEncontrada();
      return versoes.reduce((maior, versao) => (versao.id > maior.id ? versao : maior));
    },
  };
}
