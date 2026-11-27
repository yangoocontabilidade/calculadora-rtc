import { ErroEstruturaEntrada, ErroLeituraEntrada } from '../erros/index.js';
import { lerJsonDecimal, serializarMoeda } from '../numerico/index.js';
import { paraJsonComDecimais } from '../contrato/json-numerico.js';
import { validarPorModelo } from '../validacao/index.js';
import { avisoDeDadosSimuladosDoPedagio, calcularPedagio, calcularPedagioDetalhado, extensaoTotal } from './calculo.js';
import { MODELOS_DO_PEDAGIO, converterPedagio } from './entrada.js';

export { MODELOS_DO_PEDAGIO, converterPedagio, extensaoTotal };

/** Lê o texto JSON do pedágio mantendo a escala de cada número. */
export function lerPedagioJson(textoJson) {
  try {
    return lerJsonDecimal(textoJson);
  } catch (causa) {
    throw new ErroLeituraEntrada(causa instanceof Error ? causa.message : String(causa));
  }
}

/**
 * Pedágio: conversão, validação de estrutura e cálculo, nesta ordem.
 *
 * @param {object} bruto entrada lida do JSON
 * @param {{ dados: object, validar?: boolean, mensagens?: Record<string, string> }} opcoes
 * @returns {{ resultado: ReturnType<typeof calcularPedagio>, aliquotasAplicadas: object[], avisoDadosSimulados: number | null }}
 */
export function calcularPedagioDaEntrada(bruto, { dados, validar = true, mensagens } = {}) {
  const entrada = converterPedagio(bruto);
  if (validar) {
    const violacoes = validarPorModelo(MODELOS_DO_PEDAGIO, 'PedagioInput', entrada, { mensagens });
    if (violacoes.length > 0) throw new ErroEstruturaEntrada(violacoes);
  }
  const { resultado, aliquotasAplicadas } = calcularPedagioDetalhado(entrada, dados);
  return { resultado, aliquotasAplicadas, avisoDadosSimulados: avisoDeDadosSimuladosDoPedagio(entrada) };
}

/** Data e hora como o original as escreve: deslocamento zero vira `Z`. */
const dataHoraDeSaida = (texto) => texto.replace(/[+-]00:00$/, 'Z');

/**
 * Texto JSON do resultado do pedágio. Os totais são texto com duas casas (e rejeitam valor
 * negativo); os demais decimais são números com a escala calculada.
 */
export function resultadoDoPedagioParaJson(resultado) {
  const total = Object.fromEntries(
    Object.entries(resultado.total).map(([tributo, valores]) => [
      tributo,
      Object.fromEntries(Object.entries(valores).map(([campo, valor]) => [campo, serializarMoeda(valor)])),
    ]),
  );
  return paraJsonComDecimais({ ...resultado, dataHoraEmissao: dataHoraDeSaida(resultado.dataHoraEmissao), total });
}

export { avisoDeDadosSimuladosDoPedagio, calcularPedagio, calcularPedagioDetalhado };
