/**
 * Regimes de alíquota fixa sobre a receita (LC 214/2025, arts. 485 e 486). O montante total é
 * distribuído entre CBS, IBS estadual e IBS municipal na proporção das alíquotas de referência.
 *
 * @param {object} tabela conteúdo de `regimes-aliquota-fixa.json`
 */
export function criarResolvedorDeAliquotaFixa(tabela: object): Readonly<{
    resolver: (codigoClassificacao: string, componente: "cbs" | "ibsEstadual" | "ibsMunicipal", referencias: Record<string, import("./resolvedor.js").AliquotaResolvida> | null) => import("./resolvedor.js").AliquotaResolvida | null;
    ehAliquotaFixa: (codigo: any) => boolean;
}>;
