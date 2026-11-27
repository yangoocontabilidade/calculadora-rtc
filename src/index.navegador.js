// Ponto de entrada principal para o navegador: as funções mais usadas, sem acesso a disco. Os
// dados entram por uma fonte em memória (`criarFonteEmMemoria`). As demais funções continuam
// disponíveis pelos caminhos dos módulos (`calculadora-rtc/operacao`, `calculadora-rtc/bases` etc.).

export {
  calcularOperacao,
  calcularOperacaoComObservabilidade,
  calcularTributos,
  calcularTributosComObservabilidade,
  converterOperacao,
  lerOperacaoJson,
  ErrosDoCalculo,
} from './operacao/index.js';
export { resultadoParaJson, resultadoComObservabilidadeParaJson } from './contrato/index.js';
export { carregarDados, criarRepositorio, criarFonteEmMemoria, ErroCarregamentoDeDados } from './dados/index.js';
export { paraRespostaDeErro, ErroDominio } from './erros/index.js';
export { Decimal, lerJsonDecimal } from './numerico/index.js';
export { gerarXml, gerarXmlDoResultado } from './xml/index.js';
export { calcularPedagioDaEntrada, resultadoDoPedagioParaJson } from './pedagio/index.js';
export { consultarDadosAbertos, criarServicoDeDadosAbertos } from './dados-abertos/index.js';
