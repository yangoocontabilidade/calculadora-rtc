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
export function textoDaMemoria(modelo: string | null, valores: Readonly<Record<string, string>>): string;
/**
 * Memória de cálculo de CBS, IBS estadual ou IBS municipal. Sem resultado (situação tributária sem
 * grupo de IBS e CBS) não há onde guardar a memória e a função devolve nulo sem consultar os dados.
 *
 * @param {Omit<PedidoDeMemoria, 'tributo'>} pedido
 * @returns {string | null}
 */
export function montarMemoriaCbsIbs({ vinculo, resultado, data, dados }: Omit<PedidoDeMemoria, "tributo">): string | null;
/**
 * Memória de cálculo do Imposto Seletivo.
 *
 * @param {Omit<PedidoDeMemoria, 'tributo'>} pedido
 * @returns {string}
 */
export function montarMemoriaImpostoSeletivo({ vinculo, resultado, data, dados }: Omit<PedidoDeMemoria, "tributo">): string;
/**
 * Texto da memória de cálculo de um tributo do item. Não altera a saída: quem chama grava o texto
 * em `saida.memoriaCalculo`.
 *
 * @param {PedidoDeMemoria} pedido
 * @returns {string | null}
 */
export function montarMemoria(pedido: PedidoDeMemoria): string | null;
/** Texto usado quando a classificação não tem modelo de memória de cálculo. */
export const MEMORIA_NAO_ENCONTRADA: "Texto de memória de cálculo não encontrado";
export type VinculoTratamentoClassificacao = {
    tratamentoId: number;
    classificacaoId: number;
};
export type DadosDaMemoria = {
    quantidade: import("../../numerico/index.js").Decimal | null;
    unidade: string | null;
};
export type ResultadoDoCalculo = {
    /**
     * saída do tributo, ainda sem os ajustes da compra governamental
     */
    saida: object;
    dadosDaMemoria: DadosDaMemoria;
};
export type PedidoDeMemoria = {
    tributo: import("../tributos.js").Tributo;
    /**
     * vínculo que dá a fundamentação e a descrição do
     * tratamento; para CBS e IBS com desoneração é o vínculo de desoneração, não o usado no cálculo
     */
    vinculo: VinculoTratamentoClassificacao;
    /**
     * retorno de `calcularCbsIbs` ou `calcularImpostoSeletivo`
     */
    resultado: ResultadoDoCalculo | null;
    /**
     * yyyy-MM-dd
     */
    data: string;
    /**
     * repositório de consultas
     */
    dados: {
        buscarFundamentacaoClassificacao: (idClassificacao: number, data: string) => {
            textoCurto: string | null;
            memoriaCalculo: string | null;
        };
        buscarTratamentoTributario: (id: number) => {
            descricao: string | null;
        };
    };
};
