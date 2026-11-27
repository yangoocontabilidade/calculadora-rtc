/**
 * @typedef {object} AliquotaResolvida
 * @property {Decimal} valor alíquota em pontos percentuais
 * @property {'OFICIAL' | 'PROJECAO' | 'LEI_DO_ENTE' | 'INFORMADA'} situacao
 * @property {string} fundamentacao
 * @property {string | null} fonte endereço da fonte, quando há
 */
/**
 * @typedef {object} AliquotaPropria
 * @property {'estadual' | 'municipal'} esfera
 * @property {number} codigo código da UF ou código IBGE do Município
 * @property {string} inicio yyyy-MM-dd
 * @property {string | null} [fim] yyyy-MM-dd, inclusivo
 * @property {string} [valor] alíquota fixada pelo ente, em pontos percentuais
 * @property {string} [variacao] acréscimo ou decréscimo sobre a alíquota de referência, em pontos percentuais
 * @property {string} fundamentacao lei do ente
 * @property {string | null} [fonte]
 */
/**
 * Alíquotas resolvidas em formato JSON, com os valores em texto. Sem alíquotas resolvidas, os três
 * componentes saem nulos; um componente não aplicado ao item também sai nulo.
 * @param {Record<string, AliquotaResolvida | null> | null} aliquotas
 */
export function aliquotasParaJson(aliquotas: Record<string, AliquotaResolvida | null> | null): {
    [k: string]: {
        valor: any;
        situacao: any;
        fundamentacao: any;
        fonte: any;
    };
};
/**
 * Resolve as alíquotas gerais de CBS, IBS estadual e IBS municipal na data, no Estado e no
 * Município da operação.
 *
 * Usa a lei do ente, quando registrada em `proprias`, e, na falta dela, a alíquota geral da
 * tabela, que é a de referência da esfera (LC 214/2025, art. 14, § 3º). Anos posteriores ao
 * último da tabela usam o último ano (art. 366).
 *
 * @param {object} tabela conteúdo de `aliquotas-gerais.json`
 * @param {AliquotaPropria[]} [proprias] conteúdo de `aliquotas-proprias.json`
 */
export function criarResolvedorDeAliquotas(tabela: object, proprias?: AliquotaPropria[]): Readonly<{
    resolver: ({ data, codigoUf, codigoMunicipio }: {
        data: string;
        codigoUf: number | null;
        codigoMunicipio: number | null;
    }) => Record<"cbs" | "ibsEstadual" | "ibsMunicipal", AliquotaResolvida> | null;
    referencias: ({ data }: {
        data: string;
    }) => Record<"cbs" | "ibsEstadual" | "ibsMunicipal", AliquotaResolvida> | null;
}>;
/** Componentes das alíquotas gerais, com o nome usado em `aliquotasNominais`. */
export const COMPONENTES: readonly string[];
export type AliquotaResolvida = {
    /**
     * alíquota em pontos percentuais
     */
    valor: Decimal;
    situacao: "OFICIAL" | "PROJECAO" | "LEI_DO_ENTE" | "INFORMADA";
    fundamentacao: string;
    /**
     * endereço da fonte, quando há
     */
    fonte: string | null;
};
export type AliquotaPropria = {
    esfera: "estadual" | "municipal";
    /**
     * código da UF ou código IBGE do Município
     */
    codigo: number;
    /**
     * yyyy-MM-dd
     */
    inicio: string;
    /**
     * yyyy-MM-dd, inclusivo
     */
    fim?: string | null;
    /**
     * alíquota fixada pelo ente, em pontos percentuais
     */
    valor?: string;
    /**
     * acréscimo ou decréscimo sobre a alíquota de referência, em pontos percentuais
     */
    variacao?: string;
    /**
     * lei do ente
     */
    fundamentacao: string;
    fonte?: string | null;
};
import { Decimal } from '../numerico/index.js';
