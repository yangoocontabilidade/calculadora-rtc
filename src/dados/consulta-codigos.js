import * as erros from './erros-de-consulta.js';
import { umOuNenhum } from './resultado-unico.js';
import { ehPrefixo, exigirData, vigente } from './selecao.js';

const TAMANHO_NCM_COMPLETO = 8;
const TAMANHO_NBS_COMPLETO = 9;

const ausente = (valor) => valor === null || valor === undefined;

const comprimento = (texto) => (typeof texto === 'string' ? texto.length : 0);

/** `LTRIM(RTRIM(descricao, ' '), ' -')`: espaços do fim e espaços ou hifens do começo. */
const limparDescricao = (descricao) => descricao.replace(/ +$/, '').replace(/^[ -]+/, '');

/**
 * Predicados e validação de aplicabilidade de NCM ou NBS a uma classificação. As duas
 * aplicabilidades têm a mesma estrutura: vínculo com a classificação por prefixo do código e
 * exceções ligadas ao vínculo.
 */
function criarAplicabilidade({ campo, indice, tamanhoCompleto, naoInformado, naoVinculado }) {
  const vinculosDa = (idClassificacao) => indice.porClassificacao.get(idClassificacao);
  const excecoesDe = (vinculo) => indice.excecoesPorVinculo.get(vinculo.id) ?? [];
  const cobrem = (codigo, idClassificacao) => vinculosDa(idClassificacao)?.prefixos.candidatas(codigo) ?? [];

  /** A classificação tem anexo: existe vínculo vigente, qualquer que seja o código. */
  const tem = (idClassificacao, data) => (vinculosDa(idClassificacao)?.linhas ?? []).some((v) => vigente(v, data));

  /** Vínculo vigente cujo código é prefixo do informado. */
  const temAplicavel = (codigo, idClassificacao, data) =>
    cobrem(codigo, idClassificacao).some((vinculo) => vigente(vinculo, data));

  /** Exceção vigente que cobre o código, ligada a um vínculo que também o cobre (vigência do vínculo ignorada). */
  const temExcecao = (codigo, idClassificacao, data) =>
    cobrem(codigo, idClassificacao).some((vinculo) =>
      excecoesDe(vinculo).some((excecao) => vigente(excecao, data) && ehPrefixo(excecao[campo], codigo)),
    );

  /** Vínculo vigente que cobre o código sem exceção ou com alguma exceção fora da vigência. */
  const temAplicavelSemExcecao = (codigo, idClassificacao, data) =>
    cobrem(codigo, idClassificacao).some(
      (vinculo) =>
        vigente(vinculo, data) &&
        (excecoesDe(vinculo).length === 0 || excecoesDe(vinculo).some((excecao) => !vigente(excecao, data))),
    );

  function criticar(codigo, idClassificacao, codigoClassificacao, data, tributos) {
    const rejeitado = () => naoVinculado(codigo, codigoClassificacao, tributos);
    if (!temAplicavel(codigo, idClassificacao, data)) throw rejeitado();
    if (temExcecao(codigo, idClassificacao, data) && !temAplicavelSemExcecao(codigo, idClassificacao, data)) {
      throw rejeitado();
    }
  }

  /**
   * Classificação com anexo exige o código completo e critica o informado contra o anexo; sem
   * anexo, o código é aceito sem crítica.
   */
  function validar(codigo, idClassificacao, codigoClassificacao, data, tributos) {
    exigirData(data);
    const completo = comprimento(codigo) === tamanhoCompleto;
    const comAnexo = tem(idClassificacao, data);
    if (comAnexo && !completo) throw naoInformado();
    if (completo && comAnexo) criticar(codigo, idClassificacao, codigoClassificacao, data, tributos);
    return true;
  }

  return { tem, temAplicavel, temExcecao, temAplicavelSemExcecao, validar };
}

/**
 * Consultas de NCM, NBS, aplicabilidade à classificação, UF e município.
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarConsultasDeCodigos({ tabelas, indices }) {
  const ncm = criarAplicabilidade({
    campo: 'ncm',
    indice: indices.aplicabilidadeNcm,
    tamanhoCompleto: TAMANHO_NCM_COMPLETO,
    naoInformado: erros.ncmCompletoNaoInformado,
    naoVinculado: erros.ncmNaoVinculada,
  });
  const nbs = criarAplicabilidade({
    campo: 'nbs',
    indice: indices.aplicabilidadeNbs,
    tamanhoCompleto: TAMANHO_NBS_COMPLETO,
    naoInformado: erros.nbsCompletoNaoInformado,
    naoVinculado: erros.nbsNaoVinculada,
  });

  const existeVigente = (mapa, codigo, data) => {
    exigirData(data);
    const linha = mapa.get(codigo);
    return linha !== undefined && vigente(linha, data);
  };

  const descricaoDoPrefixo = (mapa, codigo, limite, data) => {
    exigirData(data);
    const linha = typeof codigo === 'string' ? mapa.get(codigo.slice(0, limite)) : undefined;
    return linha !== undefined && vigente(linha, data) ? limparDescricao(linha.descricao) : null;
  };

  /** Vínculos NBS vigentes sem exceção vigente, com a classificação vigente. */
  const vinculosNbsLivres = (data) => {
    const excecoes = indices.aplicabilidadeNbs.excecoesPorVinculo;
    return tabelas.nbs_aplicavel.filter(
      (vinculo) =>
        vigente(vinculo, data) &&
        (excecoes.get(vinculo.id) ?? []).every((excecao) => !vigente(excecao, data)) &&
        vigente(indices.classificacoesPorId.get(vinculo.classificacaoId) ?? { inicioVigencia: null }, data),
    );
  };

  function buscarUf(sigla) {
    return typeof sigla === 'string' ? indices.ufsPorSigla.get(sigla.toUpperCase()) : undefined;
  }

  return {
    /** O NCM existe e vigora na data. */
    existeNcm: (codigo, data) => existeVigente(indices.ncmPorCodigo, codigo, data),

    /** A NBS existe e vigora na data. */
    existeNbs: (codigo, data) => existeVigente(indices.nbsPorCodigo, codigo, data),

    /**
     * Descrição do NCM cujo código é o início do código informado, com `limite` caracteres.
     * @returns {string | null} descrição sem espaços do fim nem espaços e hifens do começo
     */
    buscarDescricaoNcm: (codigo, limite, data) => descricaoDoPrefixo(indices.ncmPorCodigo, codigo, limite, data),

    /** Descrição da NBS cujo código é o início do código informado, com `limite` caracteres. */
    buscarDescricaoNbs: (codigo, limite, data) => descricaoDoPrefixo(indices.nbsPorCodigo, codigo, limite, data),

    /** NCM de oito caracteres vigentes, por ordem de código. */
    listarNcmsVigentes(data) {
      exigirData(data);
      return indices.ncmsDeOitoDigitos
        .filter((linha) => vigente(linha, data))
        .map(({ codigo, descricao }) => ({ codigo, descricao }));
    },

    /** NBS de nove caracteres vigentes, por ordem de código. */
    listarNbsVigentes(data) {
      exigirData(data);
      return indices.nbsDeNoveDigitos.filter((linha) => vigente(linha, data));
    },

    temNcmAplicavel: (ncmInformado, idClassificacao, data) => ncm.temAplicavel(ncmInformado, idClassificacao, data),
    temExcecaoNcmAplicavel: (ncmInformado, idClassificacao, data) => ncm.temExcecao(ncmInformado, idClassificacao, data),
    temNcmAplicavelSemExcecao: (ncmInformado, idClassificacao, data) =>
      ncm.temAplicavelSemExcecao(ncmInformado, idClassificacao, data),
    classificacaoTemNcmAplicavel: (idClassificacao, data) => ncm.tem(idClassificacao, data),
    temNbsAplicavel: (nbsInformada, idClassificacao, data) => nbs.temAplicavel(nbsInformada, idClassificacao, data),
    temExcecaoNbsAplicavel: (nbsInformada, idClassificacao, data) => nbs.temExcecao(nbsInformada, idClassificacao, data),
    temNbsAplicavelSemExcecao: (nbsInformada, idClassificacao, data) =>
      nbs.temAplicavelSemExcecao(nbsInformada, idClassificacao, data),
    classificacaoTemNbsAplicavel: (idClassificacao, data) => nbs.tem(idClassificacao, data),

    /**
     * Valida o NCM informado contra o anexo da classificação.
     * @returns {true}
     * @throws {ErroDominio} NcmCompletoNaoInformadoException ou NcmNaoVinculadaException
     */
    validarNcmAplicavel: ncm.validar,

    /**
     * Valida a NBS informada contra o anexo da classificação.
     * @returns {true}
     * @throws {ErroDominio} NbsCompletoNaoInformadoException ou NbsNaoVinculadaException
     */
    validarNbsAplicavel: nbs.validar,

    /** NBS de nove dígitos aplicáveis à classificação, sem exceção vigente, por ordem de código. */
    listarNbsAplicaveisPorClassificacao(idClassificacao, data) {
      exigirData(data);
      const vistas = new Map();
      for (const vinculo of vinculosNbsLivres(data).filter((v) => v.classificacaoId === idClassificacao)) {
        const linha = indices.nbsPorCodigo.get(vinculo.nbs);
        if (linha && vigente(linha, data) && linha.codigo.length === TAMANHO_NBS_COMPLETO) {
          vistas.set(`${linha.codigo}\u0000${linha.descricao}`, { codigo: linha.codigo, descricao: linha.descricao });
        }
      }
      return [...vistas.values()].sort((a, b) => (a.codigo < b.codigo ? -1 : a.codigo > b.codigo ? 1 : 0));
    },

    /** Códigos das classificações vinculadas exatamente à NBS, sem exceção vigente, na ordem da tabela. */
    listarCodigosClassificacoesVinculadasPorNbs(nbsInformada, data) {
      exigirData(data);
      return vinculosNbsLivres(data)
        .filter((vinculo) => vinculo.nbs === nbsInformada)
        .map((vinculo) => indices.classificacoesPorId.get(vinculo.classificacaoId).codigo);
    },

    /** Há vínculo de NBS com a classificação, em qualquer vigência. */
    existeVinculoNbsParaClassificacao: (idClassificacao) =>
      indices.classificacoesPorId.has(idClassificacao) &&
      tabelas.nbs_aplicavel.some((vinculo) => vinculo.classificacaoId === idClassificacao),

    /**
     * Códigos das classificações de serviço (nomenclatura que contém "NBS", sem diferença entre
     * maiúsculas e minúsculas, como o LIKE do SQLite) vigentes e sem vínculo vigente com NBS.
     */
    listarCodigosClassificacoesServicoSemVinculoNbs(data) {
      exigirData(data);
      const comVinculo = new Set(tabelas.nbs_aplicavel.filter((v) => vigente(v, data)).map((v) => v.classificacaoId));
      if (comVinculo.has(null)) return [];
      return tabelas.classificacao_tributaria
        .filter(
          (c) =>
            typeof c.nomenclatura === 'string' &&
            c.nomenclatura.toUpperCase().includes('NBS') &&
            vigente(c, data) &&
            !comVinculo.has(c.id),
        )
        .map((c) => c.codigo);
    },

    /**
     * Código da UF pela sigla, sem diferença entre maiúsculas e minúsculas.
     * @returns {number}
     * @throws {ErroDominio} UfNaoEncontradaException
     */
    buscarCodigoUf(sigla) {
      const uf = buscarUf(sigla);
      if (uf === undefined) throw erros.ufNaoEncontrada(sigla);
      return uf.codigo;
    },

    /** @throws {ErroDominio} UfNaoEncontradaException */
    validarUf(sigla) {
      if (buscarUf(sigla) === undefined) throw erros.ufNaoEncontrada(sigla);
    },

    /** Todas as UFs, na ordem da tabela. */
    listarUfs: () => tabelas.uf,

    /**
     * Valida o município e sua UF. Sem sigla de UF a comparação é indefinida no SQL e o
     * município existente é aceito.
     * @throws {ErroDominio} MunicipioNaoEncontradoException ou MunicipioNaoPertencenteException
     */
    validarMunicipio(codigoMunicipio, siglaUf) {
      const municipio = indices.municipiosPorCodigo.get(codigoMunicipio);
      const uf = municipio && indices.ufsPorCodigo.get(municipio.uf);
      if (!uf) throw erros.municipioNaoEncontrado(codigoMunicipio);
      if (!ausente(siglaUf) && uf.sigla.toLowerCase() !== String(siglaUf).toLowerCase()) {
        throw erros.municipioNaoPertencente(codigoMunicipio, siglaUf);
      }
    },

    /** O município existe e pertence à UF da sigla informada. */
    existeMunicipio: (codigoMunicipio, siglaUf) =>
      (indices.municipiosPorSiglaDaUf.get(String(siglaUf).toLowerCase()) ?? []).some(
        (municipio) => municipio.codigo === codigoMunicipio,
      ),

    /** Municípios da UF, na ordem da tabela. */
    listarMunicipiosPorUf: (siglaUf) => indices.municipiosPorSiglaDaUf.get(String(siglaUf).toLowerCase()) ?? [],

    /**
     * Sigla da UF do município.
     * @throws {ErroDominio} MunicipioNaoEncontradoException
     */
    buscarUfPorMunicipio(codigoMunicipio) {
      const municipio = indices.municipiosPorCodigo.get(codigoMunicipio);
      if (municipio === undefined) throw erros.municipioNaoEncontrado(codigoMunicipio);
      return indices.ufsPorCodigo.get(municipio.uf).sigla;
    },
  };
}
