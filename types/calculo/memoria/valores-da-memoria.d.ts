/**
 * Valores da memória de CBS e IBS, lidos da saída do tributo. Ausências viram `0`, exceto norma,
 * tratamento e unidade, que viram texto vazio. A desoneração não é apurada e sai sempre `0`.
 *
 * @param {import('../calculo-tributo.js').SaidaCbsIbs} saida
 * @param {Decimal | null} quantidade
 * @param {string | null} unidade
 * @param {TextosDaMemoria} textos
 * @returns {Readonly<Record<string, string>>}
 */
export function valoresCbsIbs(saida: import("../calculo-tributo.js").SaidaCbsIbs, quantidade: Decimal | null, unidade: string | null, textos: TextosDaMemoria): Readonly<Record<string, string>>;
/**
 * Valores da memória do Imposto Seletivo. Ausências viram texto vazio, e os marcadores de redução,
 * diferimento e desoneração não existem aqui, portanto também saem vazios. A base é obrigatória:
 * sem ela a montagem falha, como no original.
 *
 * @param {import('../calculo-imposto-seletivo.js').SaidaImpostoSeletivo} saida
 * @param {Decimal | null} quantidade
 * @param {string | null} unidade
 * @param {TextosDaMemoria} textos
 * @returns {Readonly<Record<string, string>>}
 */
export function valoresImpostoSeletivo(saida: import("../calculo-imposto-seletivo.js").SaidaImpostoSeletivo, quantidade: Decimal | null, unidade: string | null, textos: TextosDaMemoria): Readonly<Record<string, string>>;
export type Decimal = import("../../numerico/index.js").Decimal;
export type TextosDaMemoria = {
    /**
     * texto curto da fundamentação legal da classificação
     */
    norma: string | null;
    /**
     * descrição do tratamento tributário
     */
    tratamento: string | null;
};
