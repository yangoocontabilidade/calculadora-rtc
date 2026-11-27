import { Decimal, dividir, dividirPorCem, multiplicar } from '../numerico/index.js';
import { criarErro } from '../erros/index.js';
import { TRIBUTOS } from '../calculo/tributos.js';
import { AVISOS_DE_DADOS_SIMULADOS } from '../operacao/aviso-dados-simulados.js';
import { aliquotasParaJson } from '../aliquotas/resolvedor.js';

/**
 * Trechos de pedágio e totais por tributo. Cada trecho recebe a alíquota padrão de CBS, de IBS
 * estadual (pela UF do trecho) e de IBS municipal (pelo município do trecho), rateada pela
 * fração da extensão do trecho na extensão total e aplicada sobre a mesma base de cálculo.
 */

const campoInvalido = (mensagem) => criarErro('CampoInvalidoException', { mensagem });

function validarNumerosUnicos(trechos) {
  const vistos = new Set();
  for (const { numero } of trechos) {
    if (vistos.has(numero)) throw campoInvalido(`Número de trecho duplicado: ${numero}`);
    vistos.add(numero);
  }
}

/** Soma das extensões informadas; a escala é a maior das parcelas. */
export const extensaoTotal = (trechos) =>
  trechos.map(({ extensao }) => extensao).filter((extensao) => extensao !== null).reduce((total, valor) => total.somar(valor), Decimal.ZERO);

/** Alíquota padrão como fração, com escala 8 (por exemplo 0.9% vira 0.00900000). */
function aliquotaPadrao(dados, tributo, data, codigoUf, codigoMunicipio) {
  return dividirPorCem(dados.buscarAliquotaPadrao(tributo.codigo, codigoUf, codigoMunicipio, data).valorAplicavel);
}

/** Alíquota e alíquota efetiva em pontos percentuais (escala 6) e o tributo do trecho (escala 8). */
function tributoDoTrecho(aliquota, aliquotaEfetiva, baseCalculo) {
  return {
    aliquota: aliquota.deslocarVirgulaDireita(2),
    aliquotaEfetiva: aliquotaEfetiva.deslocarVirgulaDireita(2),
    tributoCalculado: multiplicar(baseCalculo, aliquotaEfetiva),
  };
}

/**
 * Alíquotas do trecho como fração. A partir de 2027 vêm das alíquotas gerais da calculadora (lei
 * do ente, alíquota oficial ou projeção), porque as tabelas oficiais só têm referência para 2026 e
 * a calculadora oficial responde alíquota não encontrada nesses anos.
 */
function aliquotasDoTrecho(trecho, codigoUf, { data, dados }) {
  const resolvidas = Number(data.slice(0, 4)) >= 2027 ? dados.resolverAliquotasGerais({ data, codigoUf, codigoMunicipio: trecho.municipio }) : null;
  if (resolvidas !== null) {
    return {
      cbs: dividirPorCem(resolvidas.cbs.valor),
      ibsEstadual: dividirPorCem(resolvidas.ibsEstadual.valor),
      ibsMunicipal: dividirPorCem(resolvidas.ibsMunicipal.valor),
      resolvidas,
    };
  }
  return {
    cbs: aliquotaPadrao(dados, TRIBUTOS.CBS, data, null, null),
    ibsEstadual: aliquotaPadrao(dados, TRIBUTOS.IBS_ESTADUAL, data, codigoUf, null),
    ibsMunicipal: aliquotaPadrao(dados, TRIBUTOS.IBS_MUNICIPAL, data, null, trecho.municipio),
    resolvidas: dados.resolverAliquotasGerais({ data, codigoUf, codigoMunicipio: trecho.municipio }),
  };
}

function calcularTrecho(trecho, contexto) {
  const { baseCalculo, total, dados } = contexto;
  const codigoUf = dados.buscarCodigoUf(trecho.uf);
  const { cbs, ibsEstadual, ibsMunicipal, resolvidas } = aliquotasDoTrecho(trecho, codigoUf, contexto);
  if (cbs === null || ibsEstadual === null || ibsMunicipal === null) throw campoInvalido('Erro ao obter alíquotas');
  const efetiva = (aliquota) => dividir(aliquota.multiplicar(trecho.extensao), total);
  return {
    aliquotasAplicadas: resolvidas,
    numero: trecho.numero,
    municipio: trecho.municipio,
    uf: trecho.uf,
    baseCalculo,
    extensaoTrecho: trecho.extensao,
    cbs: tributoDoTrecho(cbs, efetiva(cbs), baseCalculo),
    ibsEstadual: tributoDoTrecho(ibsEstadual, efetiva(ibsEstadual), baseCalculo),
    ibsMunicipal: tributoDoTrecho(ibsMunicipal, efetiva(ibsMunicipal), baseCalculo),
  };
}

function totalDoTributo(trechos, campo) {
  const total = trechos.reduce((soma, trecho) => soma.somar(trecho[campo].tributoCalculado), Decimal.ZERO);
  return { baseCalculo: trechos[0].baseCalculo, valorApurado: total, valorDevido: total, valorTributo: total };
}

/**
 * Calcula a CBS e o IBS do pedágio. O original calcula os trechos em paralelo; havendo falha em
 * mais de um, o motor relata a do primeiro trecho na ordem de entrada. Os trechos saem em ordem
 * crescente de número.
 *
 * @param {object} entrada pedágio já convertido (`dataHoraEmissao`, `codigoMunicipioOrigem`,
 *   `ufMunicipioOrigem`, `cst`, `cClassTrib`, `baseCalculo`, `trechos`)
 * @param {object} dados repositório de consultas
 * @throws {import('../erros/index.js').ErroDominio} número de trecho repetido, município inválido
 *   ou alíquota não encontrada
 */
export function calcularPedagio(entrada, dados) {
  return calcularPedagioDetalhado(entrada, dados).resultado;
}

/**
 * Mesmo cálculo de {@link calcularPedagio}, devolvendo também as alíquotas gerais aplicadas a cada
 * trecho, com a situação e a fundamentação de cada uma.
 */
export function calcularPedagioDetalhado(entrada, dados) {
  const { trechos } = entrada;
  validarNumerosUnicos(trechos);
  dados.validarMunicipio(entrada.codigoMunicipioOrigem, entrada.ufMunicipioOrigem);
  for (const trecho of trechos) dados.validarMunicipio(trecho.municipio, trecho.uf);

  const contexto = {
    baseCalculo: entrada.baseCalculo,
    data: entrada.dataHoraEmissao.slice(0, 10),
    total: extensaoTotal(trechos),
    dados,
  };
  const comAliquotas = trechos.map((trecho) => calcularTrecho(trecho, contexto)).sort((a, b) => a.numero - b.numero);
  const calculados = comAliquotas.map(({ aliquotasAplicadas, ...trecho }) => trecho);
  const aliquotasAplicadas = comAliquotas.map(({ numero, aliquotasAplicadas: aplicadas }) => ({ numero, ...aliquotasParaJson(aplicadas) }));
  return { resultado: montarResultado(entrada, contexto, calculados), aliquotasAplicadas };
}

function montarResultado(entrada, contexto, calculados) {
  return {
    dataHoraEmissao: entrada.dataHoraEmissao,
    municipioOrigem: entrada.codigoMunicipioOrigem,
    ufMunicipioOrigem: entrada.ufMunicipioOrigem,
    cst: entrada.cst,
    cClassTrib: entrada.cClassTrib,
    baseCalculo: entrada.baseCalculo,
    extensaoTotal: contexto.total,
    trechos: calculados,
    total: {
      cbsTotal: totalDoTributo(calculados, 'cbs'),
      ibsEstadualTotal: totalDoTributo(calculados, 'ibsEstadual'),
      ibsMunicipalTotal: totalDoTributo(calculados, 'ibsMunicipal'),
    },
  };
}

/** Aviso de dados simulados do pedágio: caso geral a partir de 2027, senão nenhum. */
export function avisoDeDadosSimuladosDoPedagio(entrada) {
  return entrada.dataHoraEmissao.slice(0, 10) < '2027-01-01' ? null : AVISOS_DE_DADOS_SIMULADOS.CASO_GERAL;
}
