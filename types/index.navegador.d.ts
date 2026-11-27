export { calcularOperacao, calcularOperacaoComObservabilidade, calcularTributos, calcularTributosComObservabilidade, converterOperacao, lerOperacaoJson, ErrosDoCalculo } from "./operacao/index.js";
export { resultadoParaJson, resultadoComObservabilidadeParaJson } from "./contrato/index.js";
export { carregarDados, criarRepositorio, criarFonteEmMemoria, ErroCarregamentoDeDados } from "./dados/index.js";
export { paraRespostaDeErro, ErroDominio } from "./erros/index.js";
export { Decimal, lerJsonDecimal } from "./numerico/index.js";
export { gerarXml, gerarXmlDoResultado } from "./xml/index.js";
export { calcularPedagioDaEntrada, resultadoDoPedagioParaJson } from "./pedagio/index.js";
export { consultarDadosAbertos, criarServicoDeDadosAbertos } from "./dados-abertos/index.js";
