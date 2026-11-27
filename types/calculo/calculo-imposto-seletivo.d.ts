/**
 * Valor do Imposto Seletivo que entra na base de CBS e IBS; zero se o tributo devido não foi calculado.
 * @param {SaidaImpostoSeletivo | null} saida
 * @returns {Decimal}
 */
export function valorImpostoSeletivo(saida: SaidaImpostoSeletivo | null): Decimal;
/**
 * Calcula o Imposto Seletivo de um item. A alíquota e a alíquota efetiva não são avaliadas, então
 * as variáveis `aliquota` e `aliquotaEfetiva` valem zero nas expressões. A base e o tributo
 * calculado não têm guarda de expressão vazia.
 *
 * @param {ContextoImpostoSeletivo} contexto
 * @returns {{ saida: SaidaImpostoSeletivo, dadosDaMemoria: object }}
 */
export function calcularImpostoSeletivo(contexto: ContextoImpostoSeletivo): {
    saida: SaidaImpostoSeletivo;
    dadosDaMemoria: object;
};
/**
 * Alíquotas do Imposto Seletivo aplicáveis ao item. A ad valorem está em percentagem e a ad rem
 * é o valor por unidade de medida.
 */
export type AliquotaImpostoSeletivo = {
    aliquotaAdValorem: Decimal | null;
    aliquotaAdRem: Decimal | null;
    unidadeMedida?: string | null;
};
export type ContextoImpostoSeletivo = {
    item: import("./modelo-do-item.js").ItemNormalizado & {
        impostoSeletivo: import("./modelo-do-item.js").ImpostoSeletivoDoItem;
    };
    tratamentoClassificacao: {
        tratamentoId: number;
        classificacaoId: number;
    };
    aliquotaImpostoSeletivo: AliquotaImpostoSeletivo;
    dados: ReturnType<typeof import("../dados/index.js").criarRepositorio>;
};
/**
 * Saída do Imposto Seletivo, com os nomes e as escalas do original e sem formatação.
 */
export type SaidaImpostoSeletivo = {
    CSTIS: string;
    cClassTribIS: string;
    vBCIS: Decimal;
    /**
     * alíquota ad valorem em percentagem
     */
    pIS: Decimal | null;
    /**
     * alíquota ad rem, mantida por compatibilidade
     */
    pISEspec: Decimal | null;
    /**
     * alíquota ad rem
     */
    adRemIS: Decimal | null;
    uTrib: string | null;
    qTrib: Decimal | null;
    /**
     * nulo se o tratamento não tem expressão de tributo devido
     */
    vIS: Decimal | null;
    /**
     * preenchida pela etapa de memória de cálculo
     */
    memoriaCalculo: string | null;
};
import { Decimal } from '../numerico/index.js';
