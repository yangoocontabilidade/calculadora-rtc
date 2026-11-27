/**
 * Executa uma consulta de dados abertos pelo caminho e pelos parâmetros, como o controlador do
 * original.
 *
 * @param {ReturnType<typeof import('./servico.js').criarServicoDeDadosAbertos>} servico
 * @param {string} caminho por exemplo `/calculadora/dados-abertos/ncm` ou só `/ncm`
 * @param {Record<string, string | undefined>} [parametros]
 * @param {{ hoje?: () => string, aplicacao?: { versaoAplicacao?: string | null, perfis?: string[] } }} [opcoes] data
 *   de hoje (`yyyy-MM-dd`), usada quando `/dfe/grupos` vem sem data, e versão da aplicação para `/versao`
 * @returns {{ corpo: unknown, avisoDadosSimulados: number | null }}
 * @throws {Error} rota inexistente (`RangeError`), parâmetro ausente ou inválido, ou erro da consulta
 */
export function consultarDadosAbertos(servico: ReturnType<typeof import("./servico.js").criarServicoDeDadosAbertos>, caminho: string, parametros?: Record<string, string | undefined>, { hoje, aplicacao }?: {
    hoje?: () => string;
    aplicacao?: {
        versaoAplicacao?: string | null;
        perfis?: string[];
    };
}): {
    corpo: unknown;
    avisoDadosSimulados: number | null;
};
/** Rotas: caminho, parâmetros de consulta e a chamada ao serviço; `aviso` marca as que enviam o aviso de dados simulados. */
export const ROTAS: any[];
