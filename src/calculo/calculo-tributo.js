import { Decimal, arredondarInterno, dividir, dividirPorCem, multiplicar } from '../numerico/index.js';
import { criarErro, ErroDominio } from '../erros/index.js';
import { TRIBUTOS } from './tributos.js';
import { obterAliquotaNominal, valorImpostoSeletivoInformado } from './modelo-do-item.js';
import { ESTAGIOS_CBS_IBS, avaliarNoEstagio, expressaoPreenchida } from './vocabulario-e-estagios.js';
import { obterTipoDeAliquota, selecionarAliquota } from './tipos-de-aliquota.js';

/**
 * Entradas do cálculo de um tributo de CBS e IBS para um item.
 *
 * @typedef {object} ContextoCbsIbs
 * @property {import('./tributos.js').Tributo} tributo CBS, IBS estadual ou IBS municipal
 * @property {number | null} codigoUf código da UF, usado só no IBS estadual
 * @property {number | null} codigoMunicipio código do município, usado só no IBS municipal
 * @property {import('./modelo-do-item.js').ItemNormalizado} item
 * @property {{ tratamentoId: number, classificacaoId: number }} tratamentoClassificacao
 *   vínculo cujo tratamento e classificação calculam o tributo
 * @property {Decimal | null} impostoSeletivoCalculado imposto seletivo apurado para o item
 * @property {boolean} temTributacaoRegular o item é uma suspensão com tributação regular informada
 * @property {string} data yyyy-MM-dd
 * @property {string | null} tpEnteGov tipo de ente da compra governamental, se houver
 * @property {Decimal | null} pRedutorCompraGov redutor da compra governamental, em percentagem
 * @property {ReturnType<typeof import('../dados/index.js').criarRepositorio>} dados
 * @property {Record<string, object> | null} [monofasia] parâmetros da monofasia por componente, quando o item a tem
 */

/**
 * Resultado de um tributo, com os mesmos grupos do original e valores sem formatação.
 *
 * @typedef {object} SaidaCbsIbs
 * @property {Decimal | null} aliquota
 * @property {Decimal} baseCalculo
 * @property {Decimal | null} quantidade
 * @property {Decimal | null} tributoCalculado
 * @property {Decimal | null} tributoDevido
 * @property {{ pRedAliq: Decimal, pAliqEfet: Decimal } | null} grupoReducao
 * @property {object | null} tributacaoRegular
 * @property {object | null} compraGovernamental
 * @property {{ vDif: Decimal, pDif: Decimal } | null} grupoDiferimento
 * @property {object} grupoMonofasia
 * @property {string | null} memoriaCalculo preenchida pela etapa de memória de cálculo
 */

const FATOR_PERCENTUAL = 2;

const ZERO = Decimal.ZERO;

/** `\b` do original: a palavra inteira, sem prefixo ou sufixo de identificador. */
const USO_DE_ALIQUOTA = /\baliquota\b/;

const deslocarParaPercentagem = (valor) => valor.deslocarVirgulaDireita(FATOR_PERCENTUAL);

function expressaoUsaAliquota(expressaoAliquota) {
  return expressaoPreenchida(expressaoAliquota) && USO_DE_ALIQUOTA.test(expressaoAliquota);
}

/** A tributação regular só substitui o CST e o cClassTrib quando a suspensão informa o grupo. */
function identificarTributacaoRegular(item, temTributacaoRegular) {
  if (!temTributacaoRegular) return { cst: null, cClassTrib: null };
  return { cst: item.tributacaoRegular.cst, cClassTrib: item.tributacaoRegular.cClassTrib };
}

function calcularPercentualReducao({ dados, data, tributo }, tratamento, classificacao) {
  if (!tratamento.inPossuiPercentualReducao) return null;
  return dividirPorCem(dados.buscarPercentualReducao(classificacao.id, tributo.codigo, data));
}

function montarValoresIniciais({ item, impostoSeletivoCalculado, pRedutorCompraGov }, selecao, percentualReducao) {
  const impostoSeletivo = item.impostoSeletivo ?? null;
  return {
    aliquota: selecao.valorAliquota,
    quantidade: item.quantidade,
    percentualReducao,
    pRedutorCompraGov,
    aliquotaAdRemPrincipal: selecao.monofasia.aliquotaAdRemPrincipal,
    aliquotaAdRemSecundaria: selecao.monofasia.aliquotaAdRemSecundaria,
    variacaoPontoPercentual: selecao.monofasia.variacaoPontoPercentual,
    pBio: selecao.monofasia.percentualBiocombustivel,
    percentualDiferimento: selecao.monofasia.percentualDiferimento,
    baseCalculoInformada: item.baseCalculo,
    impostoSeletivoInformado: impostoSeletivo === null ? null : valorImpostoSeletivoInformado(impostoSeletivo),
    impostoSeletivoCalculado,
  };
}

function calcularAliquota(tratamento, selecao, valores) {
  const { expressaoAliquota } = tratamento;
  if (selecao.aliquotaInformadaAplicada && !expressaoUsaAliquota(expressaoAliquota)) {
    // A alíquota nominal informada prevalece sobre uma expressão fixa, como "0" ou "2.08/100".
    return selecao.valorAliquota;
  }
  return expressaoPreenchida(expressaoAliquota)
    ? avaliarNoEstagio(expressaoAliquota, ESTAGIOS_CBS_IBS.aliquota, valores)
    : null;
}

function calcularAliquotaEfetiva(tratamento, valores) {
  const { expressaoAliquotaEfetiva } = tratamento;
  return expressaoPreenchida(expressaoAliquotaEfetiva)
    ? avaliarNoEstagio(expressaoAliquotaEfetiva, ESTAGIOS_CBS_IBS.aliquotaEfetiva, valores)
    : null;
}

/**
 * Base de cálculo pela expressão do tratamento. Base negativa é recusada: na calculadora oficial
 * ela vira zero sem aviso, e o tributo sai zero.
 */
function calcularBaseCalculo(tratamento, valores) {
  const base = avaliarNoEstagio(tratamento.expressaoBaseCalculo, ESTAGIOS_CBS_IBS.baseCalculo, valores);
  if (base.sinal() < 0) {
    throw criarErro('ErroGenericoValidacaoException', { mensagem: `A base de cálculo de CBS e IBS resultante é negativa (${base.paraTextoPlano()})` });
  }
  return base;
}

function calcularTributoDevido(tratamento, valores) {
  const { expressaoTributoDevido } = tratamento;
  return expressaoPreenchida(expressaoTributoDevido)
    ? avaliarNoEstagio(expressaoTributoDevido, ESTAGIOS_CBS_IBS.tributoDevido, valores)
    : null;
}

/**
 * Dedução do diferimento: o tributo devido é o calculado menos o valor diferido, sem ficar
 * negativo, e o tributo calculado permanece o da operação. A calculadora oficial subtrai o valor
 * diferido duas vezes, o que reduz o devido sempre que o percentual de diferimento é menor que 100%.
 *
 * @param {Decimal} tributoCalculado
 * @param {Decimal} valorDiferimento
 * @returns {{ tributoCalculado: Decimal, tributoDevido: Decimal }}
 */
export function deduzirDiferimento(tributoCalculado, valorDiferimento) {
  const devido = arredondarInterno(tributoCalculado.subtrair(valorDiferimento));
  return { tributoCalculado, tributoDevido: limitarEmZero(devido) };
}

function limitarEmZero(valor) {
  return valor.sinal() < 0 ? ZERO : valor;
}

function calcularDiferimento(tratamento, valores, tributoCalculado) {
  const { expressaoPercentualDiferimento, expressaoValorDiferimento } = tratamento;
  if (!expressaoPreenchida(expressaoPercentualDiferimento) || !expressaoPreenchida(expressaoValorDiferimento)) {
    return null;
  }
  const percentual = avaliarNoEstagio(expressaoPercentualDiferimento, ESTAGIOS_CBS_IBS.percentualDiferimento, valores);
  const valor = avaliarNoEstagio(expressaoValorDiferimento, ESTAGIOS_CBS_IBS.valorDiferimento, {
    ...valores,
    percentualDiferimento: percentual,
  });
  return { percentual, valor, ...deduzirDiferimento(tributoCalculado, valor) };
}

function montarGrupoCompraGovernamental(tpEnteGov, tributo, aliquotaEfetiva, valor) {
  if (tpEnteGov === null || tpEnteGov === undefined) return null;
  const grupo = {
    pAliqIBSUF: ZERO,
    vTribIBSUF: ZERO,
    pAliqIBSMun: ZERO,
    vTribIBSMun: ZERO,
    pAliqCBS: ZERO,
    vTribCBS: ZERO,
  };
  switch (tributo) {
    case TRIBUTOS.CBS:
      return { ...grupo, pAliqCBS: deslocarParaPercentagem(aliquotaEfetiva), vTribCBS: valor };
    case TRIBUTOS.IBS_ESTADUAL:
      return { ...grupo, pAliqIBSUF: deslocarParaPercentagem(aliquotaEfetiva), vTribIBSUF: valor };
    case TRIBUTOS.IBS_MUNICIPAL:
      return { ...grupo, pAliqIBSMun: deslocarParaPercentagem(aliquotaEfetiva), vTribIBSMun: valor };
    default:
      throw new ErroDominio({
        excecao: 'RuntimeException',
        mensagem: `Tributo ${tributo.sigla} nao possui compra governamental`,
      });
  }
}

function montarGrupoReducao(classificacao, aliquotaEfetiva, percentualReducao, aliquotaDivididaPorCem) {
  if (percentualReducao === null || aliquotaEfetiva === null || !classificacao.inGrupoReducao) return null;
  return {
    pRedAliq: deslocarParaPercentagem(percentualReducao),
    pAliqEfet: aliquotaDivididaPorCem ? deslocarParaPercentagem(aliquotaEfetiva) : aliquotaEfetiva,
  };
}

function montarTributacaoRegular({ cst, cClassTrib, baseCalculo, aliquota, percentualReducao, aliquotaDivididaPorCem, possuiPercentualReducao }) {
  let aliquotaEfetiva = aliquota;
  if (possuiPercentualReducao && percentualReducao !== null) {
    aliquotaEfetiva = multiplicar(aliquota, Decimal.UM.subtrair(percentualReducao));
  }
  return {
    cst,
    cClassTrib,
    baseCalculo,
    aliquotaEfetiva: aliquotaDivididaPorCem ? deslocarParaPercentagem(aliquotaEfetiva) : aliquotaEfetiva,
    tributoDevido: multiplicar(baseCalculo, aliquotaEfetiva),
  };
}

function montarGrupoDiferimento(diferimento) {
  if (diferimento === null) return null;
  return { vDif: diferimento.valor, pDif: deslocarParaPercentagem(diferimento.percentual) };
}

/**
 * Volume de biocombustível correspondente à quantidade do combustível fóssil: q * pBio / (1 - pBio).
 * A calculadora oficial arredonda o fator antes de multiplicar pela quantidade.
 */
function volumeDeBiocombustivel(quantidade, pBio) {
  return pBio === null ? ZERO : dividir(multiplicar(quantidade, pBio), Decimal.UM.subtrair(pBio));
}

function montarEtapaMonofasica(quantidade, aliquotaAdRem, valor) {
  return { quantidade, aliquotaAdRem, valor };
}

/**
 * Grupo de monofasia. Recebe a alíquota e a alíquota efetiva no lugar das alíquotas ad rem principal
 * e secundária, como o original: nas expressões da monofasia o resultado da alíquota é a ad rem
 * principal ou a mistura e o da alíquota efetiva é a ad rem secundária.
 */
function montarGrupoMonofasia(classificacao, { quantidade, aliquota, aliquotaEfetiva, tributoCalculado, tributoDevido, variacaoPontoPercentual, pBio }) {
  const grupo = { tributoMonofasico: null, tributoSujeitoRetencao: null, tributoRetido: null, tributoDiferido: null };
  if (classificacao.inGrupoMonofasiaPadrao) {
    grupo.tributoMonofasico = montarEtapaMonofasica(
      classificacao.inGrupoMonofasiaRet ? dividir(quantidade.multiplicar(variacaoPontoPercentual), Decimal.CEM) : quantidade,
      classificacao.inGrupoMonofasiaRet ? aliquotaEfetiva : aliquota,
      tributoCalculado,
    );
  }
  if (classificacao.inGrupoMonofasiaReten) {
    grupo.tributoSujeitoRetencao = montarEtapaMonofasica(volumeDeBiocombustivel(quantidade, pBio), aliquotaEfetiva, tributoDevido);
  }
  if (classificacao.inGrupoMonofasiaRet) {
    grupo.tributoRetido = montarEtapaMonofasica(quantidade, aliquota, tributoDevido);
  }
  if (classificacao.inGrupoMonofasiaDiferimento) {
    const diferido = tributoCalculado.subtrair(tributoDevido);
    grupo.tributoDiferido = {
      percentualDiferimento: tributoCalculado.ehZero() ? ZERO : deslocarParaPercentagem(dividir(diferido, tributoCalculado)),
      valorDiferimento: diferido,
    };
  }
  return grupo;
}

function aliquotaDeSaida(aliquota, aliquotaDivididaPorCem) {
  return aliquotaDivididaPorCem && aliquota !== null ? deslocarParaPercentagem(aliquota) : aliquota;
}

function montarSaida(contexto, calculo) {
  const { tributo, item, tpEnteGov, temTributacaoRegular } = contexto;
  const { classificacao, tratamento, cst, cClassTrib, selecao, valorPercentualReducao, resultados, diferimento } = calculo;
  const { aliquotaDivididaPorCem } = selecao;
  const semGrupoDeReducao = !classificacao.inGrupoReducao || (temTributacaoRegular && (tpEnteGov === null || tpEnteGov === undefined));
  const tributoCalculado = diferimento === null ? resultados.tributoCalculado : diferimento.tributoCalculado;
  const tributoDevido = diferimento === null ? resultados.tributoDevido : diferimento.tributoDevido;

  return {
    grupoReducao: semGrupoDeReducao
      ? null
      : montarGrupoReducao(classificacao, resultados.aliquotaEfetiva, valorPercentualReducao, aliquotaDivididaPorCem),
    compraGovernamental: montarGrupoCompraGovernamental(tpEnteGov, tributo, resultados.aliquotaEfetiva, tributoDevido),
    tributacaoRegular: temTributacaoRegular
      ? montarTributacaoRegular({
          cst,
          cClassTrib,
          baseCalculo: resultados.baseCalculo,
          aliquota: resultados.aliquota,
          percentualReducao: valorPercentualReducao ?? ZERO,
          aliquotaDivididaPorCem,
          possuiPercentualReducao: tratamento.inPossuiPercentualReducao,
        })
      : null,
    grupoDiferimento: montarGrupoDiferimento(diferimento),
    grupoMonofasia: montarGrupoMonofasia(classificacao, {
      quantidade: item.quantidade,
      aliquota: resultados.aliquota,
      aliquotaEfetiva: resultados.aliquotaEfetiva,
      tributoCalculado,
      tributoDevido,
      variacaoPontoPercentual: selecao.monofasia.variacaoPontoPercentual,
      pBio: selecao.monofasia.percentualBiocombustivel,
    }),
    tributoCalculado: temTributacaoRegular ? ZERO : tributoCalculado,
    tributoDevido: temTributacaoRegular ? ZERO : tributoDevido,
    aliquota: temTributacaoRegular ? ZERO : aliquotaDeSaida(resultados.aliquota, aliquotaDivididaPorCem),
    baseCalculo: resultados.baseCalculo,
    quantidade: item.quantidade,
    memoriaCalculo: null,
  };
}

/**
 * IBS dos combustíveis em 2027 e 2028: a alíquota incide sobre o valor da operação, só nas etapas
 * em que a CBS é cobrada (LC 214/2025, art. 344, parágrafo único, III). As demais etapas não
 * têm IBS.
 */
function ibsSobreOValorDaOperacao(classificacao, item, aliquotaAdValorem) {
  const valorDaOperacao = item.baseCalculo ?? ZERO;
  const valor = classificacao.inGrupoMonofasiaPadrao ? multiplicar(valorDaOperacao, aliquotaAdValorem) : ZERO;
  return { aliquota: ZERO, aliquotaEfetiva: ZERO, baseCalculo: valorDaOperacao, tributoCalculado: valor, tributoDevido: ZERO };
}

/** Componente das alíquotas gerais correspondente a cada tributo de CBS e IBS. */
const COMPONENTE_DO_TRIBUTO = Object.freeze({
  [TRIBUTOS.CBS.codigo]: 'cbs',
  [TRIBUTOS.IBS_ESTADUAL.codigo]: 'ibsEstadual',
  [TRIBUTOS.IBS_MUNICIPAL.codigo]: 'ibsMunicipal',
});

/**
 * Calcula um tributo de CBS e IBS para um item.
 *
 * Devolve nulo quando a situação tributária do item não tem grupo de IBS e CBS nem de monofasia. Caso contrário
 * devolve `{ saida, dadosDaMemoria }`: a saída do tributo e os dados brutos de que a montagem da
 * memória de cálculo precisa.
 *
 * @param {ContextoCbsIbs} contexto
 * @returns {{ saida: SaidaCbsIbs, dadosDaMemoria: object } | null}
 */
export function calcularCbsIbs(contexto) {
  const { tributo, item, data, dados, temTributacaoRegular, codigoUf, codigoMunicipio } = contexto;

  const tratamento = dados.buscarTratamentoTributario(contexto.tratamentoClassificacao.tratamentoId);
  const classificacao = dados.buscarClassificacaoTributariaParaCalculo(contexto.tratamentoClassificacao.classificacaoId);
  const situacao = dados.consultarSituacaoTributariaPorCodigo(item.cst, tributo.codigo, data);
  const { cst, cClassTrib } = identificarTributacaoRegular(item, temTributacaoRegular);

  // Dos tratamentos com ajuste, têm cálculo definido em lei a monofasia dos combustíveis e os
  // regimes de alíquota fixa. A locação de imóvel sobre a receita bruta (221001), cujo tratamento
  // não tem ajuste, calcula pelas alíquotas nominais, que a preparação do item preenche com a
  // parcela do regime quando a entrada não as informa.
  const componente = COMPONENTE_DO_TRIBUTO[tributo.codigo];
  const monofasia = tratamento.inPossuiMonofasia ? (contexto.monofasia?.[componente] ?? null) : null;
  const ajusteSemMonofasia = tratamento.inPossuiAjuste && !tratamento.inPossuiMonofasia;
  const aliquotaFixa = ajusteSemMonofasia
    ? dados.resolverAliquotaFixa(classificacao.codigo, componente, { data, codigoUf, codigoMunicipio })
    : null;
  if (ajusteSemMonofasia && aliquotaFixa === null) {
    throw criarErro('ErroFaltaImplementacaoException', { classificacao: classificacao.codigo });
  }

  const valorPercentualReducao = calcularPercentualReducao(contexto, tratamento, classificacao);
  const selecao = selecionarAliquota({
    tipoAliquota: obterTipoDeAliquota(classificacao),
    tributo,
    classificacao,
    tratamento,
    aliquotaInformada: aliquotaFixa?.valor ?? obterAliquotaNominal(tributo, item),
    item,
    codigoUf,
    codigoMunicipio,
    data,
    cst,
    cClassTrib,
    dados,
    monofasia,
  });

  const valores = montarValoresIniciais(contexto, selecao, valorPercentualReducao);
  const aliquota = calcularAliquota(tratamento, selecao, valores);

  valores.aliquota = aliquota;
  const aliquotaEfetiva = calcularAliquotaEfetiva(tratamento, valores);

  valores.aliquotaEfetiva = aliquotaEfetiva;
  const baseCalculo = calcularBaseCalculo(tratamento, valores);

  valores.baseCalculo = baseCalculo;
  const tributoCalculado = avaliarNoEstagio(tratamento.expressaoTributoCalculado, ESTAGIOS_CBS_IBS.tributoCalculado, valores);

  valores.tributoCalculado = tributoCalculado;
  const tributoDevido = calcularTributoDevido(tratamento, valores);
  const diferimento = calcularDiferimento(tratamento, valores, tributoCalculado);

  // A situação monofásica (CST 620) só indica o grupo gIBSCBSMono; a calculadora oficial exige o
  // indicador do grupo gIBSCBS e descartaria o cálculo da monofasia.
  if (!situacao.indGibscbs && !situacao.indGibscbsmono) return null;

  const resultados = monofasia?.adValorem
    ? ibsSobreOValorDaOperacao(classificacao, item, monofasia.adValorem)
    : { aliquota, aliquotaEfetiva, baseCalculo, tributoCalculado, tributoDevido };
  const calculo = { classificacao, tratamento, cst, cClassTrib, selecao, valorPercentualReducao, resultados, diferimento };
  return {
    saida: montarSaida(contexto, calculo),
    dadosDaMemoria: {
      tratamentoTributario: tratamento,
      classificacao,
      cst,
      cClassTrib,
      quantidade: item.quantidade,
      unidade: item.unidade ?? null,
      data,
      valorPercentualReducao,
      aliquotaDivididaPorCem: selecao.aliquotaDivididaPorCem,
      resultados: {
        ...resultados,
        percentualDiferimento: diferimento?.percentual ?? null,
        valorDiferimento: diferimento?.valor ?? null,
      },
    },
  };
}
