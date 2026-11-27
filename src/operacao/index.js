import { avisoDeDadosSimulados } from './aviso-dados-simulados.js';
import { calcularTributosDetalhado } from './calculadora.js';
import { calcularTributosComObservabilidade } from './observabilidade.js';

export {
  CAMPOS_DOS_COMPONENTES,
  ErroLeituraEntrada,
  converterOperacao,
  converterItem,
  lerOperacaoJson,
  dataDoFatoGerador,
} from './entrada.js';
export { ENTES_GOVERNAMENTAIS, OPERACOES_GOVERNAMENTAIS } from './entes-governamentais.js';
export { ELEMENTOS_DA_BASE, calcularBasesPorComponentes, possuiComponentes } from './base-por-componentes.js';
export { determinarNomenclatura, validarNomenclaturaDoDocumento, validarVinculoTipoDfe } from './documento-fiscal.js';
export {
  ANO_DAS_ALIQUOTAS_NOMINAIS,
  analisarAliquotaImpostoSeletivo,
  completarAliquotasNominais,
  normalizarItem,
  obterTratamentoClassificacao,
  prepararItem,
  validarAliquotasNominais,
  validarBaseCalculoComComponentes,
  validarBaseCalculoLegado,
  validarNcmNbs,
  validarQuantidadeEUnidade,
} from './preparacao-item.js';
export { consolidarCompraGovernamental, criarTributacaoCompraGovernamental, valoresEfetivos } from './compra-governamental.js';
export { montarMonofasia } from './monofasia.js';
export { montarGrupoIbsCbs, montarIbsCbs } from './grupo-ibs-cbs.js';
export { IBS_HABILITADO_POR_PADRAO, calcularTributosDoItem } from './tributos-do-item.js';
export { totalizarOperacao } from './totais.js';
export {
  aliquotasAplicadasParaJson,
  calcularItem,
  calcularItemDetalhado,
  calcularTributos,
  calcularTributosDetalhado,
  prepararOperacao,
} from './calculadora.js';
export { ErrosDoCalculo, calcularTributosComObservabilidade } from './observabilidade.js';
export { AVISOS_DE_DADOS_SIMULADOS, avisoDeDadosSimulados } from './aviso-dados-simulados.js';

/**
 * Cálculo no modo normal com o aviso de dados simulados, que só é avaliado quando o cálculo termina.
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {import('./calculadora.js').OpcoesDoCalculo} opcoes
 */
export function calcularOperacao(entrada, opcoes) {
  const { resultado, aliquotasAplicadas } = calcularTributosDetalhado(entrada, opcoes);
  return { resultado, aliquotasAplicadas, avisoDadosSimulados: avisoDeDadosSimulados(entrada) };
}

/**
 * Cálculo no modo de observabilidade com o aviso de dados simulados.
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {Parameters<typeof calcularTributosComObservabilidade>[1]} opcoes
 */
export function calcularOperacaoComObservabilidade(entrada, opcoes) {
  const resultado = calcularTributosComObservabilidade(entrada, opcoes);
  return { resultado, avisoDadosSimulados: avisoDeDadosSimulados(entrada) };
}
export { MENSAGENS_EN, MENSAGENS_PT_BR } from '../validacao/index.js';
export { MODELOS as REGRAS_DE_ESTRUTURA } from './estrutura/regras.js';
export { criarValidadorDeEstrutura, textoDoValorRejeitado, validarEstruturaDaOperacao } from './estrutura/validacao.js';
