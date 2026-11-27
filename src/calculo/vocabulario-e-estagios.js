import { Decimal } from '../numerico/index.js';
import { compilarExpressao } from '../expressoes/index.js';
import { criarErro } from '../erros/index.js';

/** Nomes das variáveis que as expressões dos tratamentos tributários podem usar. */
export const VARIAVEIS = Object.freeze({
  BASE_CALCULO: 'baseCalculo',
  IMPOSTO_SELETIVO_CALCULADO: 'impostoSeletivoCalculado',
  BASE_CALCULO_INFORMADA: 'baseCalculoInformada',
  IMPOSTO_SELETIVO_INFORMADO: 'impostoSeletivoInformado',
  ALIQUOTA_EFETIVA: 'aliquotaEfetiva',
  REDUTOR: 'redutor',
  AJUSTE: 'ajuste',
  ALIQUOTA_AD_REM: 'aliquotaAdRem',
  ALIQUOTA_AD_VALOREM: 'aliquotaAdValorem',
  ALIQUOTA_REFERENCIA: 'aliquotaReferencia',
  ALIQUOTA_PADRAO_OU_REFERENCIA: 'aliquotaPadraoOuReferencia',
  PERCENTUAL_REDUCAO: 'percentualReducao',
  PERCENTUAL_REDUCAO_COMPRA_GOV: 'pRedutorCompraGov',
  ALIQUOTA: 'aliquota',
  QUANTIDADE: 'quantidade',
  TRIBUTO_CALCULADO: 'tributoCalculado',
  PERCENTUAL_DIFERIMENTO: 'percentualDiferimento',
  ALIQUOTA_AD_REM_PRINCIPAL: 'aliquotaAdRemPrincipal',
  ALIQUOTA_AD_REM_SECUNDARIA: 'aliquotaAdRemSecundaria',
  VARIACAO_PONTO_PERCENTUAL: 'variacaoPontoPercentual',
  PERCENTUAL_BIOCOMBUSTIVEL: 'pBio',
});

export const VOCABULARIO = new Set(Object.values(VARIAVEIS));

const V = VARIAVEIS;

/** Auxiliares de alíquota que o cálculo de CBS e IBS nunca preenche: valem sempre zero. */
const AUXILIARES = [
  V.ALIQUOTA_PADRAO_OU_REFERENCIA,
  V.ALIQUOTA_REFERENCIA,
  V.ALIQUOTA_AD_VALOREM,
  V.ALIQUOTA_AD_REM,
  V.AJUSTE,
  V.REDUTOR,
];

const MONOFASIA = [
  V.ALIQUOTA_AD_REM_PRINCIPAL,
  V.ALIQUOTA_AD_REM_SECUNDARIA,
  V.VARIACAO_PONTO_PERCENTUAL,
  V.PERCENTUAL_BIOCOMBUSTIVEL,
];

const ENTRADAS_DA_BASE = [
  V.QUANTIDADE,
  V.ALIQUOTA,
  V.ALIQUOTA_EFETIVA,
  V.BASE_CALCULO_INFORMADA,
  V.IMPOSTO_SELETIVO_INFORMADO,
  V.IMPOSTO_SELETIVO_CALCULADO,
  V.PERCENTUAL_REDUCAO,
];

const baseCalculo = [...ENTRADAS_DA_BASE, ...AUXILIARES, ...MONOFASIA, V.PERCENTUAL_DIFERIMENTO];
const tributoCalculado = [...baseCalculo, V.BASE_CALCULO];
const tributoDevido = [...tributoCalculado, V.TRIBUTO_CALCULADO];

const diferimento = [
  V.TRIBUTO_CALCULADO,
  V.QUANTIDADE,
  V.BASE_CALCULO,
  V.ALIQUOTA,
  V.ALIQUOTA_EFETIVA,
  V.BASE_CALCULO_INFORMADA,
  V.IMPOSTO_SELETIVO_INFORMADO,
  V.IMPOSTO_SELETIVO_CALCULADO,
  V.PERCENTUAL_REDUCAO,
  ...AUXILIARES,
];

/**
 * Variáveis disponíveis em cada estágio de expressão de CBS e IBS. Uma variável fora do estágio
 * não entra no mapa e a expressão que a usa falha na avaliação.
 */
export const ESTAGIOS_CBS_IBS = Object.freeze({
  aliquota: Object.freeze([V.ALIQUOTA, V.QUANTIDADE, V.PERCENTUAL_REDUCAO, ...AUXILIARES, ...MONOFASIA, V.PERCENTUAL_DIFERIMENTO]),
  aliquotaEfetiva: Object.freeze([
    V.QUANTIDADE,
    V.ALIQUOTA,
    V.PERCENTUAL_REDUCAO,
    V.PERCENTUAL_REDUCAO_COMPRA_GOV,
    ...AUXILIARES,
    ...MONOFASIA,
    V.PERCENTUAL_DIFERIMENTO,
  ]),
  baseCalculo: Object.freeze(baseCalculo),
  tributoCalculado: Object.freeze(tributoCalculado),
  tributoDevido: Object.freeze(tributoDevido),
  percentualDiferimento: Object.freeze(diferimento),
  valorDiferimento: Object.freeze([V.PERCENTUAL_DIFERIMENTO, ...diferimento]),
});

const entradasDoImpostoSeletivo = [
  V.QUANTIDADE,
  V.ALIQUOTA,
  V.ALIQUOTA_EFETIVA,
  V.BASE_CALCULO_INFORMADA,
  V.IMPOSTO_SELETIVO_INFORMADO,
  V.IMPOSTO_SELETIVO_CALCULADO,
  V.PERCENTUAL_REDUCAO,
  ...AUXILIARES,
];

/** Estágios do Imposto Seletivo: alíquota e alíquota efetiva não são avaliadas. */
export const ESTAGIOS_IMPOSTO_SELETIVO = Object.freeze({
  baseCalculo: Object.freeze(entradasDoImpostoSeletivo),
  tributoCalculado: Object.freeze([...entradasDoImpostoSeletivo, V.BASE_CALCULO]),
  tributoDevido: Object.freeze([...entradasDoImpostoSeletivo, V.BASE_CALCULO, V.TRIBUTO_CALCULADO]),
});

/**
 * Monta o mapa de variáveis de um estágio a partir dos valores atuais do cálculo. Valor ausente
 * vira zero; variável que o estágio não prevê fica de fora.
 *
 * @param {readonly string[]} variaveisDoEstagio
 * @param {Readonly<Record<string, Decimal | null | undefined>>} valores
 * @returns {Map<string, Decimal>}
 */
export function montarMapaDoEstagio(variaveisDoEstagio, valores) {
  const mapa = new Map();
  for (const nome of variaveisDoEstagio) {
    mapa.set(nome, valores[nome] ?? Decimal.ZERO);
  }
  return mapa;
}

/** Texto com algum caractere que não seja espaço; nulo e texto vazio não contam. */
export function expressaoPreenchida(texto) {
  return typeof texto === 'string' && texto.trim() !== '';
}

const expressoesCompiladas = new Map();

function compilar(texto) {
  let expressao = expressoesCompiladas.get(texto);
  if (expressao === undefined) {
    expressao = compilarExpressao(texto);
    expressoesCompiladas.set(texto, expressao);
  }
  return expressao;
}

/**
 * Avalia a expressão no estágio. Não protege contra expressão nula ou vazia: o chamador decide
 * se a expressão é opcional naquele estágio.
 *
 * @param {string} texto
 * @param {readonly string[]} variaveisDoEstagio
 * @param {Readonly<Record<string, Decimal | null | undefined>>} valores
 * @returns {Decimal}
 */
export function avaliarNoEstagio(texto, variaveisDoEstagio, valores) {
  try {
    return compilar(texto).avaliar(montarMapaDoEstagio(variaveisDoEstagio, valores));
  } catch (causa) {
    // Na calculadora oficial a falha de expressão escapa como erro interno; aqui ela é o CAL-008.
    throw criarErro('ErroAvaliadorExpressaoAritmeticaException', { erro: causa instanceof Error ? causa.message : String(causa) });
  }
}
