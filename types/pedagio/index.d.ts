/** Lê o texto JSON do pedágio mantendo a escala de cada número. */
export function lerPedagioJson(textoJson: any): any;
/**
 * Pedágio: conversão, validação de estrutura e cálculo, nesta ordem.
 *
 * @param {object} bruto entrada lida do JSON
 * @param {{ dados: object, validar?: boolean, mensagens?: Record<string, string> }} opcoes
 * @returns {{ resultado: ReturnType<typeof calcularPedagio>, aliquotasAplicadas: object[], avisoDadosSimulados: number | null }}
 */
export function calcularPedagioDaEntrada(bruto: object, { dados, validar, mensagens }?: {
    dados: object;
    validar?: boolean;
    mensagens?: Record<string, string>;
}): {
    resultado: ReturnType<typeof calcularPedagio>;
    aliquotasAplicadas: object[];
    avisoDadosSimulados: number | null;
};
/**
 * Texto JSON do resultado do pedágio. Os totais são texto com duas casas (e rejeitam valor
 * negativo); os demais decimais são números com a escala calculada.
 */
export function resultadoDoPedagioParaJson(resultado: any): string;
import { calcularPedagio } from './calculo.js';
import { MODELOS_DO_PEDAGIO } from './entrada.js';
import { converterPedagio } from './entrada.js';
import { extensaoTotal } from './calculo.js';
import { avisoDeDadosSimuladosDoPedagio } from './calculo.js';
import { calcularPedagioDetalhado } from './calculo.js';
export { MODELOS_DO_PEDAGIO, converterPedagio, extensaoTotal, avisoDeDadosSimuladosDoPedagio, calcularPedagio, calcularPedagioDetalhado };
