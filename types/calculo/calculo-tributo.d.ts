/**
 * Dedução do diferimento: o tributo devido é o calculado menos o valor diferido, sem ficar
 * negativo, e o tributo calculado permanece o da operação. A calculadora oficial subtrai o valor
 * diferido duas vezes, o que reduz o devido sempre que o percentual de diferimento é menor que 100%.
 *
 * @param {Decimal} tributoCalculado
 * @param {Decimal} valorDiferimento
 * @returns {{ tributoCalculado: Decimal, tributoDevido: Decimal }}
 */
export function deduzirDiferimento(tributoCalculado: Decimal, valorDiferimento: Decimal): {
    tributoCalculado: Decimal;
    tributoDevido: Decimal;
};
/**
 * Calcula um tributo de CBS e IBS para um item.
 *
 * Devolve nulo quando a situação tributária do item não tem grupo de IBS e CBS nem de monofasia. Caso contrário
 * devolve `{ saida, dadosDaMemoria }`: a saída do tributo e os dados brutos de que a montagem da
 * memória de cálculo precisa.
 *
 * @param {ContextoCbsIbs} contexto
 * @returns {{ saida: SaidaCbsIbs, dadosDaMemoria: object } | null}
 */
export function calcularCbsIbs(contexto: ContextoCbsIbs): {
    saida: SaidaCbsIbs;
    dadosDaMemoria: object;
} | null;
/**
 * Entradas do cálculo de um tributo de CBS e IBS para um item.
 */
export type ContextoCbsIbs = {
    /**
     * CBS, IBS estadual ou IBS municipal
     */
    tributo: import("./tributos.js").Tributo;
    /**
     * código da UF, usado só no IBS estadual
     */
    codigoUf: number | null;
    /**
     * código do município, usado só no IBS municipal
     */
    codigoMunicipio: number | null;
    item: import("./modelo-do-item.js").ItemNormalizado;
    /**
     *   vínculo cujo tratamento e classificação calculam o tributo
     */
    tratamentoClassificacao: {
        tratamentoId: number;
        classificacaoId: number;
    };
    /**
     * imposto seletivo apurado para o item
     */
    impostoSeletivoCalculado: Decimal | null;
    /**
     * o item é uma suspensão com tributação regular informada
     */
    temTributacaoRegular: boolean;
    /**
     * yyyy-MM-dd
     */
    data: string;
    /**
     * tipo de ente da compra governamental, se houver
     */
    tpEnteGov: string | null;
    /**
     * redutor da compra governamental, em percentagem
     */
    pRedutorCompraGov: Decimal | null;
    dados: ReturnType<typeof import("../dados/index.js").criarRepositorio>;
    /**
     * parâmetros da monofasia por componente, quando o item a tem
     */
    monofasia?: Record<string, object> | null;
};
/**
 * Resultado de um tributo, com os mesmos grupos do original e valores sem formatação.
 */
export type SaidaCbsIbs = {
    aliquota: Decimal | null;
    baseCalculo: Decimal;
    quantidade: Decimal | null;
    tributoCalculado: Decimal | null;
    tributoDevido: Decimal | null;
    grupoReducao: {
        pRedAliq: Decimal;
        pAliqEfet: Decimal;
    } | null;
    tributacaoRegular: object | null;
    compraGovernamental: object | null;
    grupoDiferimento: {
        vDif: Decimal;
        pDif: Decimal;
    } | null;
    grupoMonofasia: object;
    /**
     * preenchida pela etapa de memória de cálculo
     */
    memoriaCalculo: string | null;
};
import { Decimal } from '../numerico/index.js';
