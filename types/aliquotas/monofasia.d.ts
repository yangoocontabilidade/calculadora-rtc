/**
 * Alíquotas do regime específico dos combustíveis (LC 214/2025, arts. 172 a 180).
 *
 * @param {object} tabela conteúdo de `monofasia-combustiveis.json`
 */
export function criarResolvedorDaMonofasia(tabela: object): Readonly<{
    /** Cadastro do combustível, ou nulo se o código não está na tabela. */
    combustivel: (codigo: any) => any;
    /** Códigos dos combustíveis cadastrados. */
    codigos: () => string[];
    cbsAdRem: (codigo: string, data: string) => import("./resolvedor.js").AliquotaResolvida | null;
    ibsSobreOValor: (data: string) => {
        fundamentacao: string;
        fonte: string | null;
    } | null;
    periodoDoIbsSobreOValor: () => {
        inicio: string;
        fim: string;
    } | null;
}>;
