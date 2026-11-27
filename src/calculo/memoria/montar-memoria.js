import { TRIBUTOS } from '../tributos.js';
import { substituirMarcadores } from './substituir-marcadores.js';
import { valoresCbsIbs, valoresImpostoSeletivo } from './valores-da-memoria.js';

/** Texto usado quando a classificação não tem modelo de memória de cálculo. */
export const MEMORIA_NAO_ENCONTRADA = 'Texto de memória de cálculo não encontrado';

/**
 * Espaços em branco no sentido do Java (`Character.isWhitespace`): ao contrário do `trim` do
 * JavaScript, não inclui os espaços inquebráveis U+00A0, U+2007 e U+202F.
 */
const SOMENTE_BRANCOS = /^[\t\n\v\f\r\x1C-\x1F \u1680\u2000-\u2006\u2008-\u200A\u2028\u2029\u205F\u3000]*$/;

const emBranco = (texto) => texto === null || texto === undefined || SOMENTE_BRANCOS.test(texto);

/**
 * @typedef {object} VinculoTratamentoClassificacao
 * @property {number} tratamentoId
 * @property {number} classificacaoId
 *
 * @typedef {object} DadosDaMemoria
 * @property {import('../../numerico/index.js').Decimal | null} quantidade
 * @property {string | null} unidade
 *
 * @typedef {object} ResultadoDoCalculo
 * @property {object} saida saída do tributo, ainda sem os ajustes da compra governamental
 * @property {DadosDaMemoria} dadosDaMemoria
 *
 * @typedef {object} PedidoDeMemoria
 * @property {import('../tributos.js').Tributo} tributo
 * @property {VinculoTratamentoClassificacao} vinculo vínculo que dá a fundamentação e a descrição do
 *   tratamento; para CBS e IBS com desoneração é o vínculo de desoneração, não o usado no cálculo
 * @property {ResultadoDoCalculo | null} resultado retorno de `calcularCbsIbs` ou `calcularImpostoSeletivo`
 * @property {string} data yyyy-MM-dd
 * @property {{
 *   buscarFundamentacaoClassificacao: (idClassificacao: number, data: string) => { textoCurto: string | null, memoriaCalculo: string | null },
 *   buscarTratamentoTributario: (id: number) => { descricao: string | null },
 * }} dados repositório de consultas
 */

/**
 * Preenche o modelo de memória de cálculo da classificação com os valores dados.
 *
 * @param {string | null} modelo
 * @param {Readonly<Record<string, string>>} valores
 * @returns {string}
 */
export function textoDaMemoria(modelo, valores) {
  return emBranco(modelo) ? MEMORIA_NAO_ENCONTRADA : substituirMarcadores(modelo, valores);
}

/** A fundamentação é consultada antes do tratamento, e a falha de cada consulta interrompe a montagem. */
function consultarTextos(vinculo, data, dados) {
  const fundamentacao = dados.buscarFundamentacaoClassificacao(vinculo.classificacaoId, data);
  const tratamento = dados.buscarTratamentoTributario(vinculo.tratamentoId);
  return { modelo: fundamentacao.memoriaCalculo, norma: fundamentacao.textoCurto, tratamento: tratamento.descricao };
}

/**
 * Memória de cálculo de CBS, IBS estadual ou IBS municipal. Sem resultado (situação tributária sem
 * grupo de IBS e CBS) não há onde guardar a memória e a função devolve nulo sem consultar os dados.
 *
 * @param {Omit<PedidoDeMemoria, 'tributo'>} pedido
 * @returns {string | null}
 */
export function montarMemoriaCbsIbs({ vinculo, resultado, data, dados }) {
  if (resultado === null || resultado === undefined) return null;
  const { saida, dadosDaMemoria } = resultado;
  const textos = consultarTextos(vinculo, data, dados);
  return textoDaMemoria(textos.modelo, valoresCbsIbs(saida, dadosDaMemoria.quantidade, dadosDaMemoria.unidade, textos));
}

/**
 * Memória de cálculo do Imposto Seletivo.
 *
 * @param {Omit<PedidoDeMemoria, 'tributo'>} pedido
 * @returns {string}
 */
export function montarMemoriaImpostoSeletivo({ vinculo, resultado, data, dados }) {
  const { saida, dadosDaMemoria } = resultado;
  const textos = consultarTextos(vinculo, data, dados);
  return textoDaMemoria(
    textos.modelo,
    valoresImpostoSeletivo(saida, dadosDaMemoria.quantidade, dadosDaMemoria.unidade, textos),
  );
}

/**
 * Texto da memória de cálculo de um tributo do item. Não altera a saída: quem chama grava o texto
 * em `saida.memoriaCalculo`.
 *
 * @param {PedidoDeMemoria} pedido
 * @returns {string | null}
 */
export function montarMemoria(pedido) {
  return pedido.tributo === TRIBUTOS.IS ? montarMemoriaImpostoSeletivo(pedido) : montarMemoriaCbsIbs(pedido);
}
