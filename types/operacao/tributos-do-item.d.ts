/**
 * Tributos do item (grupo tribCalc do resultado): Imposto Seletivo e grupo IBSCBS.
 *
 * @param {import('./preparacao-item.js').ItemPreparado} preparado
 * @param {{ dados: object, ibsHabilitado?: boolean, montarMemoria?: MontarMemoria | null }} opcoes
 * @returns {{ IS: object | null, IBSCBS: object }}
 */
export function calcularTributosDoItem(preparado: import("./preparacao-item.js").ItemPreparado, opcoes: {
    dados: object;
    ibsHabilitado?: boolean;
    montarMemoria?: MontarMemoria | null;
}): {
    IS: object | null;
    IBSCBS: object;
};
/** O cálculo do IBS vem habilitado no perfil de execução local do original. */
export const IBS_HABILITADO_POR_PADRAO: true;
/**
 * Função opcional que monta a memória de cálculo de um tributo. Recebe os dados do tributo e
 * devolve o texto, ou nulo para deixar o campo sem memória.
 */
export type MontarMemoria = (pedido: {
    tipo: "IMPOSTO_SELETIVO" | "CBS_IBS";
    tributo: import("../calculo/tributos.js").Tributo;
    tratamentoClassificacao: {
        tratamentoId: number;
        classificacaoId: number;
    };
    saida: object;
    dadosDaMemoria: object;
    quantidade: import("../numerico/index.js").Decimal | null;
    unidade: string | null;
    data: string;
    dados: object;
}) => string | null | undefined;
