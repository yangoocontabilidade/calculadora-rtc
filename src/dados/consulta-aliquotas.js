import { Decimal } from '../numerico/index.js';
import * as erros from './erros-de-consulta.js';
import { umOuNenhum } from './resultado-unico.js';
import { ehPrefixo, exigirData, vigente } from './selecao.js';

const chaveDe = (...partes) => partes.join(':');

const ausente = (valor) => valor === null || valor === undefined;

/** Valor negativo em qualquer uma das alíquotas combinadas. */
const ehNegativo = (valor) => valor.sinal() < 0;

/**
 * Compõe o valor aplicável a partir da referência e da alíquota padrão, na ordem de validação do
 * sistema oficial. O valor de padrão devolvido já é o combinado com a referência.
 */
function comporAliquota(valorReferencia, padrao) {
  if (valorReferencia === null) throw erros.aliquotaReferenciaNaoEncontrada();
  if (ehNegativo(valorReferencia)) throw erros.aliquotaNegativa('referencia');
  const formaAplicacao = padrao?.formaAplicacao ?? null;
  let valorPadrao = padrao?.valor ?? null;
  if (valorPadrao === null) {
    if (formaAplicacao !== null) throw erros.aliquotaPadraoNaoEncontrada();
    return { valorReferencia, valorPadrao, formaAplicacao, valorAplicavel: valorReferencia };
  }
  if (ehNegativo(valorPadrao)) throw erros.aliquotaNegativa('padrao');
  if (formaAplicacao === null) throw erros.formaAplicacaoNaoDefinida();
  valorPadrao = combinarComReferencia(valorReferencia, valorPadrao, formaAplicacao);
  if (ehNegativo(valorPadrao)) throw erros.aliquotaNegativa('aplicavel');
  return { valorReferencia, valorPadrao, formaAplicacao, valorAplicavel: valorPadrao };
}

function combinarComReferencia(valorReferencia, valorPadrao, formaAplicacao) {
  switch (formaAplicacao) {
    case 'ACRESCIMO':
      return valorReferencia.somar(valorPadrao);
    case 'DECRESCIMO':
      return valorReferencia.subtrair(valorPadrao);
    case 'SUBSTITUICAO':
      return valorPadrao;
    default:
      throw erros.formaAplicacaoNaoTratada();
  }
}

/**
 * Linhas de alíquota ligadas a um código (NCM ou NBS) que se aplicam ao código informado:
 * o código da linha é prefixo do informado, a linha vigora na data, atende ao filtro da
 * consulta e nenhuma exceção vigente ligada a ela cobre o código informado ou o código da
 * própria linha. Vêm do prefixo mais longo para o mais curto.
 */
function selecionarPorPrefixo({ campo, existentes, indice, codigo, data, aceita }) {
  if (!existentes.has(codigo)) return [];
  const cobertaPorExcecao = (aliquota) =>
    (indice.excecoesPorAliquota.get(aliquota.id) ?? []).some(
      (excecao) =>
        vigente(excecao, data) && (ehPrefixo(excecao[campo], codigo) || ehPrefixo(excecao[campo], aliquota[campo])),
    );
  return indice.prefixos
    .candidatas(codigo)
    .filter((aliquota) => vigente(aliquota, data) && aceita(aliquota) && !cobertaPorExcecao(aliquota));
}

/**
 * Consultas de alíquotas, percentuais de redução, redutor de compra governamental e percentual
 * de transferência de CBS. Valores decimais saem como `Decimal`, na escala em que foram gravados.
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarConsultasDeAliquotas({ indices }) {
  const adValoremDoTributo = (aliquota, idTributo) => {
    const adValorem = indices.adValoremPorId.get(aliquota.aliquotaAdValoremId);
    return adValorem?.tributoId === idTributo ? adValorem : null;
  };

  function selecionarServico(nbs, idTributo, idClassificacao, data) {
    return selecionarPorPrefixo({
      campo: 'nbs',
      existentes: indices.nbsPorCodigo,
      indice: indices.servicoAdValorem,
      codigo: nbs,
      data,
      aceita: (aliquota) => {
        const adValorem = adValoremDoTributo(aliquota, idTributo);
        return adValorem !== null && (ausente(idClassificacao) || adValorem.classificacaoId === idClassificacao);
      },
    });
  }

  function selecionarProdutoAdValorem(ncm, idTributo, data) {
    return selecionarPorPrefixo({
      campo: 'ncm',
      existentes: indices.ncmPorCodigo,
      indice: indices.produtoAdValorem,
      codigo: ncm,
      data,
      aceita: (aliquota) => adValoremDoTributo(aliquota, idTributo) !== null,
    });
  }

  function selecionarProdutoAdRem(ncm, idTributo, data) {
    return selecionarPorPrefixo({
      campo: 'ncm',
      existentes: indices.ncmPorCodigo,
      indice: indices.produtoAdRem,
      codigo: ncm,
      data,
      aceita: (aliquota) => {
        const adRem = indices.adRemPorId.get(aliquota.aliquotaAdRemId);
        return adRem?.tributoId === idTributo && indices.unidadesDeMedidaPorId.has(adRem.unidadeMedidaId);
      },
    });
  }

  function aliquotaAdValoremServico(nbs, idTributo, idClassificacao, data) {
    exigirData(data);
    const linha = umOuNenhum(selecionarServico(nbs, idTributo, idClassificacao, data), erros.consultaComMultiplosValores);
    return linha === null ? null : { valor: adValoremDoTributo(linha, idTributo).valor };
  }

  function valorVigenteUnico(linhas, data, naoEncontrado) {
    const linha = umOuNenhum(linhas.filter((l) => vigente(l, data)));
    if (linha?.valor == null) throw naoEncontrado();
    return linha.valor;
  }

  return {
    /**
     * Alíquota de referência do tributo na data.
     * @param {number} idTributo 1 IS, 2 CBS, 3 IBS estadual, 4 IBS municipal
     * @param {string} data yyyy-MM-dd
     * @returns {Decimal} valor em percentagem, como gravado
     * @throws {ErroDominio} AliquotaReferenciaNaoEncontradaException se não há linha vigente
     */
    buscarAliquotaReferencia(idTributo, data) {
      exigirData(data);
      return valorVigenteUnico(indices.referenciasPorTributo.get(idTributo) ?? [], data, () =>
        erros.aliquotaReferenciaNaoEncontrada(idTributo, data),
      );
    },

    /**
     * Alíquota de referência combinada com a alíquota padrão da UF e do município. A igualdade de
     * UF e município é exata: parâmetro nulo só casa com linha de padrão de UF ou município nulo.
     * @param {number} idTributo
     * @param {number | null} codigoUf
     * @param {number | null} municipio
     * @param {string} data
     * @returns {{ valorReferencia: Decimal, valorPadrao: Decimal | null, formaAplicacao: string | null, valorAplicavel: Decimal }}
     * @throws {ErroDominio} AliquotaNaoEncontradaException se não há referência vigente
     */
    buscarAliquotaPadrao(idTributo, codigoUf, municipio, data) {
      exigirData(data);
      const mesmoLocal = (padrao) =>
        (padrao.uf ?? null) === (codigoUf ?? null) && (padrao.municipio ?? null) === (municipio ?? null);
      const resultados = [];
      for (const referencia of (indices.referenciasPorTributo.get(idTributo) ?? []).filter((r) => vigente(r, data))) {
        const padroes = (indices.padroesPorReferencia.get(referencia.id) ?? []).filter(
          (padrao) => mesmoLocal(padrao) && vigente(padrao, data),
        );
        for (const padrao of padroes.length > 0 ? padroes : [null]) {
          resultados.push(comporAliquota(referencia.valor, padrao));
        }
      }
      const resultado = umOuNenhum(resultados);
      if (resultado === null) throw erros.aliquotaNaoEncontrada(idTributo, codigoUf, municipio, data);
      return resultado;
    },

    /**
     * Alíquota ad valorem ligada a uma classificação tributária, para os tipos de alíquota
     * uniforme setorial e fixa.
     * @returns {Decimal | null} nulo se não há linha ou se a linha não tem valor
     * @throws {ErroDominio} ErroGenericoValidacaoException se há mais de uma linha vigente
     */
    buscarAliquotaAdValoremPorClassificacao(idTributo, idClassificacao, data) {
      exigirData(data);
      if (ausente(idTributo) || ausente(idClassificacao)) return null;
      const candidatas = indices.adValoremPorTributoEClassificacao.get(chaveDe(idTributo, idClassificacao)) ?? [];
      const linha = umOuNenhum(
        candidatas.filter((a) => vigente(a, data)),
        erros.consultaComMultiplosValores,
      );
      return linha?.valor ?? null;
    },

    /**
     * Alíquota ad valorem de serviço pela NBS. Exige que a NBS exista e que reste exatamente uma
     * linha depois das exclusões por exceção.
     * @param {string | null} nbs
     * @param {number} idTributo
     * @param {number | null} idClassificacao sem filtro de classificação se nulo
     * @param {string} data
     * @returns {{ valor: Decimal | null } | null} nulo se nenhuma linha se aplica
     * @throws {ErroDominio} ErroGenericoValidacaoException se restar mais de uma linha
     */
    buscarAliquotaAdValoremServico: aliquotaAdValoremServico,

    /**
     * Mesma seleção de {@link buscarAliquotaAdValoremServico}, devolvendo somente o valor.
     * @returns {Decimal | null}
     */
    buscarValorAdValoremServico(nbs, idTributo, idClassificacao, data) {
      return aliquotaAdValoremServico(nbs, idTributo, idClassificacao, data)?.valor ?? null;
    },

    /**
     * Alíquota ad valorem de produto pelo NCM, escolhendo o prefixo mais longo que não foi
     * excluído por exceção. Empate de comprimento fica com a primeira linha da tabela.
     * @returns {{ valor: Decimal | null } | null} nulo se nenhuma linha se aplica
     */
    buscarAliquotaAdValoremProduto(ncm, idTributo, data) {
      exigirData(data);
      const linha = selecionarProdutoAdValorem(ncm, idTributo, data)[0];
      return linha === undefined ? null : { valor: adValoremDoTributo(linha, idTributo).valor };
    },

    /**
     * Alíquota ad rem de produto pelo NCM, com a sigla da unidade de medida.
     * @returns {{ valor: Decimal | null, unidadeMedida: string } | null}
     */
    buscarAliquotaAdRemProduto(ncm, idTributo, data) {
      exigirData(data);
      const linha = selecionarProdutoAdRem(ncm, idTributo, data)[0];
      if (linha === undefined) return null;
      const adRem = indices.adRemPorId.get(linha.aliquotaAdRemId);
      return { valor: adRem.valor, unidadeMedida: indices.unidadesDeMedidaPorId.get(adRem.unidadeMedidaId).sigla };
    },

    /** Há ao menos uma alíquota ad valorem de produto aplicável ao NCM, qualquer que seja o valor. */
    existeNcmAdValorem(ncm, idTributo, data) {
      exigirData(data);
      return selecionarProdutoAdValorem(ncm, idTributo, data).length > 0;
    },

    /** Há ao menos uma alíquota ad valorem de serviço aplicável à NBS, qualquer que seja o valor. */
    existeNbsAdValorem(nbs, idTributo, data) {
      exigirData(data);
      return selecionarServico(nbs, idTributo, null, data).length > 0;
    },

    /**
     * Percentual de redução da classificação para o tributo.
     * @returns {Decimal} valor em percentagem
     * @throws {ErroDominio} PercentualReducaoNaoEncontradoException se não há linha vigente
     */
    buscarPercentualReducao(idClassificacao, idTributo, data) {
      exigirData(data);
      return valorVigenteUnico(
        indices.percentuaisDeReducao.get(chaveDe(idClassificacao, idTributo)) ?? [],
        data,
        () => erros.percentualReducaoNaoEncontrado(idClassificacao, data),
      );
    },

    /**
     * Redutor de compra governamental. Sem tipo de ente o redutor é zero e a tabela não é lida.
     * @param {string | null} tipoEnteGovernamental
     * @returns {Decimal}
     * @throws {ErroDominio} RuntimeException se há ente e nenhuma linha vigente
     */
    buscarValorRedutorCompraGovernamental(tipoEnteGovernamental, data) {
      exigirData(data);
      if (ausente(tipoEnteGovernamental)) return Decimal.ZERO;
      return valorVigenteUnico(indices.redutoresPorInicio, data, erros.redutorNaoEncontrado);
    },

    /** Histórico dos redutores, do início de vigência mais antigo para o mais recente. */
    listarRedutoresCompraGovernamental() {
      return indices.redutoresPorInicio;
    },

    /**
     * Percentual de transferência de CBS para o ente federativo.
     * @returns {Decimal}
     * @throws {ErroDominio} RuntimeException se não há linha vigente
     */
    buscarPercentualTransferenciaCbs(data) {
      exigirData(data);
      return valorVigenteUnico(indices.transferenciasCbsPorInicio, data, erros.transferenciaCbsNaoEncontrada);
    },

    /** Histórico das transferências de CBS, do início de vigência mais antigo para o mais recente. */
    listarTransferenciasCbs() {
      return indices.transferenciasCbsPorInicio;
    },
  };
}
