import { ErroEstruturaEntrada } from '../erros/index.js';
import { validarPorModelo } from '../validacao/index.js';
import {
  converterBaseUnificada,
  converterBaseUnificadaNfse,
  converterCbsIbsMercadorias,
  converterIsMercadorias,
  converterNfse,
} from './entrada.js';
import { MODELOS_DAS_BASES } from './estrutura.js';
import { calcularBaseCbsIbsMercadorias, calcularBaseImpostoSeletivoMercadorias, calcularBaseNfse } from './mercadorias.js';
import { calcularBasesDosComponentes } from './unificada.js';
import { calcularBaseUnificadaNfse } from './unificada-nfse.js';

export { BASES, CAMPOS_DOS_COMPONENTES, ELEMENTOS_DA_BASE, NATUREZAS, OPERACOES } from './elementos.js';
export { lerJsonDaBase, lerNatureza } from './entrada.js';
export { MODELOS_DAS_BASES } from './estrutura.js';
export { calcularBasesDosComponentes } from './unificada.js';
export { OPCOES_SIMPLES_NACIONAL, REGIMES_DE_APURACAO, SITUACOES, TIPOS_DE_AJUSTE } from './unificada-nfse.js';

/**
 * Opções comuns às bases de cálculo.
 * @typedef {object} OpcoesDaBase
 * @property {boolean} [validar] valida a estrutura da entrada antes do cálculo; padrão verdadeiro
 * @property {Record<string, string>} [mensagens] textos das violações; padrão português do Brasil
 */

/**
 * Conversão, validação de estrutura e cálculo, nesta ordem, como no original: leitura do corpo,
 * validação das anotações e serviço.
 */
function processar(bruto, { converter, modelo, calcular }, { validar = true, mensagens } = {}) {
  const entrada = converter(bruto);
  if (validar) {
    const violacoes = validarPorModelo(MODELOS_DAS_BASES, modelo, entrada, { mensagens });
    if (violacoes.length > 0) throw new ErroEstruturaEntrada(violacoes);
  }
  return calcular(entrada);
}

/**
 * Base unificada de NF-e e NFC-e por componentes.
 * @param {object} bruto entrada lida do JSON (`anoFatoGerador`, `tipoDocumento`, `natureza`, `componentes`)
 * @param {OpcoesDaBase} [opcoes]
 * @returns {{ baseRG: import('../numerico/index.js').Decimal, baseIS: import('../numerico/index.js').Decimal,
 *   baseSN: import('../numerico/index.js').Decimal, avisos: string[] }}
 */
export function calcularBaseUnificada(bruto, opcoes) {
  return processar(
    bruto,
    {
      converter: converterBaseUnificada,
      modelo: 'BaseCalculoUnificadaInput',
      calcular: ({ componentes, anoFatoGerador, natureza, tipoDocumento }) =>
        calcularBasesDosComponentes({ componentes, ano: anoFatoGerador, natureza, tipoDocumento }),
    },
    opcoes,
  );
}

/**
 * Base do Imposto Seletivo sobre mercadorias.
 * @param {object} bruto
 * @param {OpcoesDaBase} [opcoes]
 * @returns {{ baseCalculo: import('../numerico/index.js').Decimal }}
 */
export function calcularBaseIsMercadorias(bruto, opcoes) {
  return processar(
    bruto,
    { converter: converterIsMercadorias, modelo: 'BaseCalculoISMercadoriasInput', calcular: calcularBaseImpostoSeletivoMercadorias },
    opcoes,
  );
}

/**
 * Base de CBS e IBS sobre mercadorias.
 * @param {object} bruto
 * @param {OpcoesDaBase} [opcoes]
 * @returns {{ baseCalculo: import('../numerico/index.js').Decimal }}
 */
export function calcularBaseCbsIbsMercadoriasDaEntrada(bruto, opcoes) {
  return processar(
    bruto,
    { converter: converterCbsIbsMercadorias, modelo: 'BaseCalculoCibsInput', calcular: calcularBaseCbsIbsMercadorias },
    opcoes,
  );
}

/**
 * Base de cálculo simples de NFS-e.
 * @param {object} bruto
 * @param {OpcoesDaBase} [opcoes]
 * @returns {{ baseCalculo: import('../numerico/index.js').Decimal }}
 */
export function calcularBaseNfseDaEntrada(bruto, opcoes) {
  return processar(bruto, { converter: converterNfse, modelo: 'NfseBaseCalculoInput', calcular: calcularBaseNfse }, opcoes);
}

/**
 * Base de cálculo unificada de NFS-e.
 * @param {object} bruto
 * @param {OpcoesDaBase} [opcoes]
 * @returns {ReturnType<typeof calcularBaseUnificadaNfse>}
 */
export function calcularBaseUnificadaNfseDaEntrada(bruto, opcoes) {
  return processar(
    bruto,
    { converter: converterBaseUnificadaNfse, modelo: 'BaseCalculoUnificadaNfseInput', calcular: calcularBaseUnificadaNfse },
    opcoes,
  );
}

export { calcularBaseCbsIbsMercadorias, calcularBaseImpostoSeletivoMercadorias, calcularBaseNfse, calcularBaseUnificadaNfse };
