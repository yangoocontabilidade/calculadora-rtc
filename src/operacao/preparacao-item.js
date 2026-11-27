import { Decimal, arredondarInterno } from '../numerico/index.js';
import { criarErro } from '../erros/index.js';
import { TRIBUTOS } from '../calculo/index.js';
import { anoDoFatoGerador, tipoEnteDaOperacao } from './entrada.js';
import { NATUREZAS, calcularBasesPorComponentes, possuiComponentes } from './base-por-componentes.js';
import { admiteImpostoSeletivo, validarNomenclaturaDoDocumento, validarVinculoTipoDfe } from './documento-fiscal.js';
import { prepararMonofasia } from './monofasia-do-item.js';

/** A partir deste ano as alíquotas nominais são exigidas e a incidência do Imposto Seletivo vem do cadastro. */
export const ANO_DAS_ALIQUOTAS_NOMINAIS = 2027;

const TRIBUTOS_CBS_IBS = 'CBS e IBS';
const TRIBUTO_IMPOSTO_SELETIVO = 'Imposto Seletivo';
const ID_IMPOSTO_SELETIVO = TRIBUTOS.IS.codigo;
const ID_CBS = TRIBUTOS.CBS.codigo;
const TAMANHO_NCM_COMPLETO = 8;
const TAMANHO_NBS_COMPLETO = 9;
const UNIDADE_PADRAO = 'UN';

const ausente = (valor) => valor === null || valor === undefined;
const vazio = (texto) => ausente(texto) || texto.trim() === '';
const preenchido = (texto) => !vazio(texto);
const ncmCompleto = (ncm) => preenchido(ncm) && ncm.length === TAMANHO_NCM_COMPLETO;
const nbsCompleta = (nbs) => preenchido(nbs) && nbs.length === TAMANHO_NBS_COMPLETO;
const ano = (data) => Number(data.slice(0, 4));

const erroGenerico = (mensagem) => criarErro('ErroGenericoValidacaoException', { mensagem });

/** Nomenclatura citada nos erros do Imposto Seletivo: o NCM, se informado, senão a NBS. */
function nomenclaturaDoItem({ ncm, nbs }) {
  return preenchido(ncm)
    ? { tipoNomenclatura: 'NCM', codigoNomenclatura: ncm }
    : { tipoNomenclatura: 'NBS', codigoNomenclatura: nbs };
}

/** Cópia do item com os valores padrão de quantidade e unidade; a entrada não é alterada. */
export function normalizarItem(item) {
  return {
    ...item,
    impostoSeletivo: ausente(item.impostoSeletivo) ? null : { ...item.impostoSeletivo },
    quantidade: item.quantidade ?? Decimal.UM,
    unidade: item.unidade ?? UNIDADE_PADRAO,
  };
}

function inferirNatureza({ ncm, nbs }) {
  if (preenchido(ncm) && preenchido(nbs)) return null;
  if (preenchido(ncm)) return NATUREZAS.BEM;
  if (preenchido(nbs)) return NATUREZAS.SERVICO;
  return null;
}

/** Confere a base declarada contra a calculada ou adota a calculada quando nada foi declarado. */
function conciliarBase(declarada, calculada, mensagemNegativa) {
  if (calculada.sinal() < 0) throw erroGenerico(mensagemNegativa);
  if (!ausente(declarada) && declarada.comparar(arredondarInterno(calculada)) !== 0) {
    throw criarErro('BaseCalculoComponentesInconsistenteException', { declarada, calculada });
  }
  return declarada ?? calculada;
}

/**
 * Bases derivadas dos componentes do grupo gComponentesBC. Com Imposto Seletivo, as duas bases
 * são conciliadas; a calculadora oficial concilia só a do Imposto Seletivo e deixa a de CBS e IBS
 * sem o valor da mercadoria.
 */
export function validarBaseCalculoComComponentes(operacao, item) {
  const bases = calcularBasesPorComponentes(
    item.gComponentesBC,
    anoDoFatoGerador(operacao),
    inferirNatureza(item),
    operacao.tpDoc,
  );
  const impostoSeletivo = item.impostoSeletivo;
  if (!ausente(impostoSeletivo)) {
    impostoSeletivo.baseCalculo = conciliarBase(
      impostoSeletivo.baseCalculo,
      bases.baseIS,
      'A base de cálculo do Imposto Seletivo calculada a partir dos componentes é negativa',
    );
  }
  item.baseCalculo = conciliarBase(item.baseCalculo, bases.baseRG, 'A base de cálculo calculada a partir dos componentes é negativa');
}

/** Base informada diretamente: obrigatória sem Imposto Seletivo e conferida contra ele quando há. */
export function validarBaseCalculoLegado(item) {
  const { impostoSeletivo, baseCalculo } = item;
  if (ausente(impostoSeletivo)) {
    if (ausente(baseCalculo)) throw criarErro('BaseCalculoNaoInformadaException');
    return;
  }
  const baseCalculoImpostoSeletivo = impostoSeletivo.baseCalculo;
  if (ausente(baseCalculoImpostoSeletivo)) {
    throw erroGenerico('A base de cálculo do Imposto Seletivo deve ser informada quando o grupo de Imposto Seletivo é informado');
  }
  const impostoInformado = impostoSeletivo.impostoInformado;
  if (ausente(baseCalculo)) {
    item.baseCalculo = arredondarInterno(baseCalculoImpostoSeletivo.somar(impostoInformado ?? Decimal.ZERO));
    return;
  }
  if (!ausente(impostoInformado)) {
    if (baseCalculo.comparar(baseCalculoImpostoSeletivo.somar(impostoInformado)) !== 0) {
      throw criarErro('BaseCalculoInconsistenteException', {
        baseCalculo,
        baseCalculoImpostoSeletivo,
        impostoSeletivoInformado: impostoInformado,
      });
    }
  } else if (baseCalculo.comparar(baseCalculoImpostoSeletivo) < 0) {
    throw criarErro('BaseCalculoMenorBaseCalculoImpostoSeletivoException', { baseCalculo, baseCalculoImpostoSeletivo });
  }
}

function validarBaseCalculo(operacao, item) {
  if (possuiComponentes(item.gComponentesBC)) validarBaseCalculoComComponentes(operacao, item);
  else validarBaseCalculoLegado(item);
}

export function validarNcmNbs({ ncm, nbs }, data, dados) {
  if (preenchido(ncm) && preenchido(nbs)) throw criarErro('NcmNbsSimultaneasException');
  if (preenchido(ncm) && !dados.existeNcm(ncm, data)) throw criarErro('NcmNaoEncontradaException', { ncm, data });
  if (preenchido(nbs) && !dados.existeNbs(nbs, data)) throw criarErro('NbsNaoEncontradaException', { nbs, data });
}

function informouAliquotasNominais(nominais) {
  if (ausente(nominais)) return false;
  const is = nominais.impostoSeletivo;
  return (
    !ausente(nominais.cbs) ||
    !ausente(nominais.ibsEstadual) ||
    !ausente(nominais.ibsMunicipal) ||
    (!ausente(is) && (!ausente(is.adValorem) || !ausente(is.adRem)))
  );
}

/**
 * Alíquotas gerais aplicáveis ao item. A partir de 2027, os componentes que a entrada não traz
 * em `aliquotasNominais` são preenchidos com a lei do ente, a alíquota oficial ou a projeção,
 * nessa ordem; os informados prevalecem. Até 2026 a entrada não é alterada, porque as alíquotas
 * vêm das tabelas oficiais, e o resultado só registra quais foram aplicadas.
 *
 * @returns {{ item: object, aliquotasAplicadas: Record<string, import('../aliquotas/resolvedor.js').AliquotaResolvida> | null, simulado: boolean }}
 */
export function completarAliquotasNominais(item, local, dados) {
  const resolvidas = dados.resolverAliquotasGerais(local);
  const informadas = item.aliquotasNominais ?? {};
  const informouAlguma = informouAliquotasNominais(item.aliquotasNominais);
  if (resolvidas === null || ano(local.data) < ANO_DAS_ALIQUOTAS_NOMINAIS) {
    return { item, aliquotasAplicadas: resolvidas, simulado: informouAlguma };
  }
  const aliquotasAplicadas = {};
  const nominais = { ...informadas };
  for (const [componente, resolvida] of Object.entries(resolvidas)) {
    if (ausente(informadas[componente])) {
      nominais[componente] = resolvida.valor;
      aliquotasAplicadas[componente] = resolvida;
    } else {
      aliquotasAplicadas[componente] = {
        valor: informadas[componente],
        situacao: 'INFORMADA',
        fundamentacao: 'Alíquota informada na entrada',
        fonte: null,
      };
    }
  }
  const simulado = informouAlguma || Object.values(aliquotasAplicadas).some((aplicada) => aplicada.situacao === 'PROJECAO');
  return { item: { ...item, aliquotasNominais: nominais }, aliquotasAplicadas, simulado };
}

/** Proibidas até 2026; a partir de 2027, obrigatórias para CBS e IBS quando o CST exige o grupo IBS/CBS. */
export function validarAliquotasNominais(item, data, dados, { exigir = true } = {}) {
  if (ano(data) < ANO_DAS_ALIQUOTAS_NOMINAIS) {
    if (informouAliquotasNominais(item.aliquotasNominais)) throw criarErro('AliquotasNominaisInformadasIndevidamenteException');
    return;
  }
  if (!exigir) return;
  const situacao = dados.consultarSituacaoTributariaPorCodigo(item.cst, ID_CBS, data);
  if (situacao === null || situacao.indGibscbs !== true) return;
  const nominais = item.aliquotasNominais;
  if (ausente(nominais) || ausente(nominais.cbs) || ausente(nominais.ibsEstadual) || ausente(nominais.ibsMunicipal)) {
    throw criarErro('AliquotasNominaisNaoInformadasException');
  }
}

/** A calculadora oficial só confere o vínculo entre classificação e CST quando o item tem NCM ou NBS. */
function validarClassificacaoCbsIbs(classificacao, cst) {
  if (classificacao.cst !== cst) {
    throw criarErro('ClassificacaoTributariaNaoVinculadaSituacaoTributariaException', {
      cClassTrib: classificacao.codigo,
      cst,
      tributo: TRIBUTOS_CBS_IBS,
    });
  }
}

function resolverClassificacaoCbsIbs(contexto, cClassTrib, cst) {
  const { dados, item, data, tipoDfe } = contexto;
  const classificacao = dados.buscarClassificacaoTributariaCbsIbs(cClassTrib, data);
  validarClassificacaoCbsIbs(classificacao, cst);
  validarVinculoTipoDfe(dados, tipoDfe, classificacao, data);
  return { classificacao, tratamento: dados.buscarTratamentoClassificacao(classificacao.id, data) };
}

/** A suspensão calcula pela tributação regular; o vínculo da suspensão fica para a memória de cálculo. */
function resolverCbsIbs(contexto) {
  const { dados, item, data, tipoDfe } = contexto;
  const original = resolverClassificacaoCbsIbs(contexto, item.cClassTrib, item.cst);
  if (original.tratamento.inExigeGrupoDesoneracao) {
    const regular = item.tributacaoRegular;
    if (ausente(regular)) {
      throw criarErro('TributacaoRegularNaoInformadaException', { cClassTrib: item.cClassTrib, cst: item.cst });
    }
    const calculo = resolverClassificacaoCbsIbs(contexto, regular.cClassTrib, regular.cst);
    if (calculo.tratamento.inIncompativelComSuspensao) {
      throw criarErro('IncompatibilidadeSuspensaoException', { cClassTrib: regular.cClassTrib, cst: regular.cst });
    }
    return { ...calculo, desoneracao: original.tratamento, temDesoneracao: true };
  }
  if (!ausente(item.tributacaoRegular) && !ausente(tipoDfe)) {
    // O grupo não participa do cálculo, mas o vínculo do seu cClassTrib com o documento é exigido.
    const informada = dados.buscarClassificacaoTributariaCbsIbs(item.tributacaoRegular.cClassTrib, data);
    validarVinculoTipoDfe(dados, tipoDfe, informada, data);
  }
  return { ...original, desoneracao: null, temDesoneracao: false };
}

function validarNomenclaturaCbsIbs({ dados, item, data, tipoDfe }, classificacao) {
  const { ncm, nbs } = item;
  if (!ausente(tipoDfe)) {
    validarNomenclaturaDoDocumento({ dados, tipoDfe, classificacao, ncm, nbs, data });
    return;
  }
  const validarNcm = () => dados.validarNcmAplicavel(ncm, classificacao.id, classificacao.codigo, data, TRIBUTOS_CBS_IBS);
  const validarNbs = () => dados.validarNbsAplicavel(nbs, classificacao.id, classificacao.codigo, data, TRIBUTOS_CBS_IBS);
  if (vazio(ncm) && vazio(nbs)) {
    validarNcm();
    validarNbs();
  }
  if (!vazio(ncm) && vazio(nbs)) validarNcm();
  if (!vazio(nbs) && vazio(ncm)) validarNbs();
}

function aliquotasNominaisDoImpostoSeletivo(item) {
  if (ausente(item.impostoSeletivo)) return null;
  return item.aliquotasNominais?.impostoSeletivo ?? null;
}

/**
 * Alíquotas do Imposto Seletivo informadas, do cadastro ou, quando o item traz o grupo do imposto,
 * automáticas pelo NCM; nulo quando nenhuma se aplica. `origem` indica de onde a alíquota veio.
 */
export function analisarAliquotaImpostoSeletivo(item, data, dados) {
  const { ncm, nbs } = item;
  const informadas = aliquotasNominaisDoImpostoSeletivo(item);
  if (!ausente(informadas?.adRem) && (ausente(item.impostoSeletivo.unidade) || item.impostoSeletivo.unidade.trim() === '')) {
    throw erroGenerico('A unidade de medida do Imposto Seletivo deve ser informada quando a alíquota ad rem é informada pelo usuário');
  }
  let aliquotaAdValorem = informadas?.adValorem ?? null;
  let aliquotaAdRem = informadas?.adRem ?? null;
  let unidadeMedida = aliquotaAdRem === null ? null : item.impostoSeletivo.unidade;
  if (ncmCompleto(ncm)) {
    aliquotaAdValorem ??= dados.buscarAliquotaAdValoremProduto(ncm, ID_IMPOSTO_SELETIVO, data)?.valor ?? null;
    if (aliquotaAdRem === null) {
      const doCadastro = dados.buscarAliquotaAdRemProduto(ncm, ID_IMPOSTO_SELETIVO, data);
      if (doCadastro !== null) {
        aliquotaAdRem = doCadastro.valor;
        unidadeMedida = doCadastro.unidadeMedida;
      }
    }
  } else if (nbsCompleta(nbs)) {
    aliquotaAdValorem ??= dados.buscarValorAdValoremServico(nbs, ID_IMPOSTO_SELETIVO, null, data);
  }
  let origem = informadas !== null && (!ausente(informadas.adValorem) || !ausente(informadas.adRem)) ? ORIGEM_INFORMADA : null;
  if (aliquotaAdValorem === null && aliquotaAdRem === null && !ausente(item.impostoSeletivo) && ncmCompleto(ncm)) {
    const automatica = dados.resolverImpostoSeletivoAutomatico({ ncm, data });
    if (automatica !== null) {
      aliquotaAdValorem = automatica.aliquotaAdValorem;
      origem = automatica;
    }
  }
  if (aliquotaAdValorem === null && aliquotaAdRem === null) return null;
  return { aliquotaAdValorem, aliquotaAdRem, unidadeMedida, origem };
}

const ORIGEM_INFORMADA = Object.freeze({ situacao: 'INFORMADA', fundamentacao: 'Alíquota informada na entrada', fonte: null });

/** Incidência pelo registro de alíquota, mesmo sem valor definido em lei. */
function existeIncidenciaImpostoSeletivo({ ncm, nbs }, data, dados) {
  if (ncmCompleto(ncm)) {
    return (
      dados.existeNcmAdValorem(ncm, ID_IMPOSTO_SELETIVO, data) ||
      dados.buscarAliquotaAdRemProduto(ncm, ID_IMPOSTO_SELETIVO, data) !== null
    );
  }
  if (nbsCompleta(nbs)) return dados.existeNbsAdValorem(nbs, ID_IMPOSTO_SELETIVO, data);
  return false;
}

export function validarQuantidadeEUnidade(item, aliquotaImpostoSeletivo) {
  const impostoSeletivo = item.impostoSeletivo;
  if (aliquotaImpostoSeletivo.aliquotaAdRem !== null && !ausente(impostoSeletivo)) {
    if (ausente(impostoSeletivo.quantidade)) {
      throw erroGenerico('A quantidade do Imposto Seletivo deve ser informada para alíquota ad rem');
    }
    if (impostoSeletivo.quantidade.sinal() <= 0) {
      throw erroGenerico('A quantidade do Imposto Seletivo deve ser maior do que zero para alíquota ad rem');
    }
    if (ausente(impostoSeletivo.unidade)) {
      throw erroGenerico('A unidade de medida do Imposto Seletivo deve ser informada para alíquota ad rem');
    }
  }
  if (!ausente(item.quantidade) && item.quantidade.sinal() <= 0) {
    throw erroGenerico('A quantidade do item deve ser maior do que zero');
  }
}

function validarIncidenciaImpostoSeletivo({ dados, item, data, tipoDfe }, aliquotaImpostoSeletivo) {
  if (!ausente(tipoDfe) && !admiteImpostoSeletivo(tipoDfe.sigla) && aliquotaImpostoSeletivo !== null) {
    const { tipoNomenclatura, codigoNomenclatura } = nomenclaturaDoItem(item);
    throw criarErro('ImpostoSeletivoNaoAdmitidoTipoDfeException', {
      tpDoc: tipoDfe.tipo,
      nomenclatura: tipoNomenclatura,
      codigo: codigoNomenclatura,
    });
  }
  if (aliquotaImpostoSeletivo === null && ano(data) >= ANO_DAS_ALIQUOTAS_NOMINAIS && existeIncidenciaImpostoSeletivo(item, data, dados)) {
    const excecao = ausente(item.impostoSeletivo) ? 'ImpostoSeletivoNaoInformadoException' : 'AliquotaImpostoSeletivoNaoInformadaException';
    throw criarErro(excecao, { ...nomenclaturaDoItem(item), data });
  }
}

function resolverImpostoSeletivo({ dados, item, data }, aliquotaImpostoSeletivo) {
  if (aliquotaImpostoSeletivo === null) return null;
  if (ausente(item.impostoSeletivo)) {
    throw criarErro('ImpostoSeletivoNaoInformadoException', { ...nomenclaturaDoItem(item), data });
  }
  validarQuantidadeEUnidade(item, aliquotaImpostoSeletivo);
  const { cst, cClassTrib } = item.impostoSeletivo;
  dados.validarCst(cst, ID_IMPOSTO_SELETIVO, data);
  const classificacao = dados.buscarClassificacaoTributariaImpostoSeletivo(cClassTrib, data);
  if (classificacao.cst !== cst) {
    throw criarErro('ClassificacaoTributariaNaoVinculadaSituacaoTributariaException', {
      cClassTrib: classificacao.codigo,
      cst,
      tributo: TRIBUTO_IMPOSTO_SELETIVO,
    });
  }
  return dados.buscarTratamentoClassificacao(classificacao.id, data);
}

/**
 * Vínculos de tratamento e classificação que calculam o item, com a alíquota do Imposto Seletivo.
 *
 * @returns {{
 *   tratamentoClassificacaoCbsIbs: object,
 *   tratamentoClassificacaoImpostoSeletivo: object | null,
 *   tratamentoClassificacaoCbsIbsDesoneracao: object | null,
 *   aliquotaImpostoSeletivo: { aliquotaAdValorem: Decimal | null, aliquotaAdRem: Decimal | null, unidadeMedida: string | null } | null,
 *   temDesoneracao: boolean,
 * }}
 */
export function obterTratamentoClassificacao(contexto) {
  const { dados, item, data } = contexto;
  const cbsIbs = resolverCbsIbs(contexto);
  validarNomenclaturaCbsIbs(contexto, cbsIbs.classificacao);
  const aliquotaImpostoSeletivo = analisarAliquotaImpostoSeletivo(item, data, dados);
  validarIncidenciaImpostoSeletivo(contexto, aliquotaImpostoSeletivo);
  return {
    tratamentoClassificacaoCbsIbs: cbsIbs.tratamento,
    tratamentoClassificacaoImpostoSeletivo: resolverImpostoSeletivo(contexto, aliquotaImpostoSeletivo),
    tratamentoClassificacaoCbsIbsDesoneracao: cbsIbs.desoneracao,
    aliquotaImpostoSeletivo,
    temDesoneracao: cbsIbs.temDesoneracao,
  };
}

/**
 * Item preparado para o cálculo dos tributos.
 * @typedef {object} ItemPreparado
 * @property {import('../calculo/modelo-do-item.js').ItemNormalizado & { numero: number | null }} item
 * @property {string} data
 * @property {number | null} codigoMunicipio
 * @property {number} codigoUf
 * @property {number | null} tpEnteGov
 * @property {Decimal} pRedutor
 * @property {ReturnType<typeof obterTratamentoClassificacao>} tratamentoClassificacao
 */

/**
 * Normaliza e valida o item na ordem do original e resolve os vínculos de cálculo.
 *
 * @param {object} contexto
 * @param {import('./entrada.js').OperacaoDeEntrada} contexto.operacao operação com a UF já resolvida
 * @param {import('./entrada.js').ItemDeEntrada} contexto.item
 * @param {string} contexto.data
 * @param {object | null} contexto.tipoDfe tipo de documento resolvido do tpDoc
 * @param {ReturnType<typeof import('../dados/index.js').criarRepositorio>} contexto.dados
 * @returns {ItemPreparado}
 */
export function prepararItem({ operacao, item: entrada, data, tipoDfe, dados }) {
  const normalizado = normalizarItem(entrada);
  // A calculadora oficial só confere a quantidade quando há alíquota de Imposto Seletivo.
  if (normalizado.quantidade.sinal() <= 0) throw erroGenerico('A quantidade do item deve ser maior do que zero');
  validarBaseCalculo(operacao, normalizado);
  validarNcmNbs(normalizado, data, dados);
  dados.validarCst(normalizado.cst, ID_CBS, data);
  const codigoUf = dados.buscarCodigoUf(operacao.uf);
  validarAliquotasNominais(normalizado, data, dados, { exigir: false });
  const { item, aliquotasAplicadas, simulado } = completarAliquotasNominais(
    normalizado,
    { data, codigoUf, codigoMunicipio: operacao.municipio },
    dados,
  );
  validarAliquotasNominais(item, data, dados);
  const tratamentoClassificacao = obterTratamentoClassificacao({ dados, item, data, tipoDfe: tipoDfe ?? null });
  const monofasia = monofasiaDoItem({ item, data, tratamentoClassificacao, aliquotasAplicadas, dados });
  const tpEnteGov = tipoEnteDaOperacao(operacao);
  return {
    item,
    data,
    codigoMunicipio: operacao.municipio,
    codigoUf,
    tpEnteGov,
    pRedutor: dados.buscarValorRedutorCompraGovernamental(tpEnteGov, data),
    tratamentoClassificacao,
    aliquotasAplicadas: monofasia === null ? aliquotasAplicadas : aliquotasDoItemMonofasico(aliquotasAplicadas, monofasia),
    simulado: monofasia === null ? simulado : monofasiaSimulada(monofasia),
    monofasia,
  };
}

/** Parâmetros da monofasia quando o tratamento do item a tem; nulo nos demais. */
function monofasiaDoItem({ item, data, tratamentoClassificacao, aliquotasAplicadas, dados }) {
  const vinculo = tratamentoClassificacao.tratamentoClassificacaoCbsIbs;
  if (ausente(vinculo)) return null;
  const tratamento = dados.buscarTratamentoTributario(vinculo.tratamentoId);
  if (!tratamento.inPossuiMonofasia) return null;
  return prepararMonofasia({ item, data, tratamento, aliquotasAplicadas, dados });
}

/**
 * No combustível a CBS é ad rem e não usa a alíquota geral; o IBS só usa as alíquotas gerais
 * quando incide sobre o valor da operação.
 */
function aliquotasDoItemMonofasico(aliquotasAplicadas, monofasia) {
  if (aliquotasAplicadas === null) return null;
  const ibsSobreOValor = monofasia.aplicadas.ibs.adValorem !== null;
  return {
    cbs: null,
    ibsEstadual: ibsSobreOValor ? aliquotasAplicadas.ibsEstadual : null,
    ibsMunicipal: ibsSobreOValor ? aliquotasAplicadas.ibsMunicipal : null,
  };
}

const monofasiaSimulada = ({ aplicadas }) => [aplicadas.cbs.situacao, aplicadas.ibs.situacao].some((situacao) => situacao !== 'OFICIAL');
