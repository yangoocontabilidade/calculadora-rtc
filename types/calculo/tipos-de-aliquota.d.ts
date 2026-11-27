/**
 * Tipo de alíquota da classificação. O tipo da classificação 510001 está ausente da tabela de
 * origem e é fixado em "Padrão".
 * @param {{ codigo: string, tipoAliquota: string | null }} classificacao
 * @returns {string | null}
 */
export function obterTipoDeAliquota(classificacao: {
    codigo: string;
    tipoAliquota: string | null;
}): string | null;
/**
 * Seleciona o valor da alíquota conforme o tipo da classificação. A alíquota nominal informada
 * prevalece sobre a busca, exceto no ramo setorial com monofasia e no de alíquotas combinadas,
 * que a ignoram.
 *
 * @param {object} entrada
 * @param {string | null} entrada.tipoAliquota
 * @param {import('./tributos.js').Tributo} entrada.tributo
 * @param {{ id: number }} entrada.classificacao
 * @param {{ inPossuiMonofasia: boolean }} entrada.tratamento
 * @param {Decimal | null} entrada.aliquotaInformada alíquota nominal em percentagem
 * @param {import('./modelo-do-item.js').ItemNormalizado} entrada.item
 * @param {number | null} entrada.codigoUf
 * @param {number | null} entrada.codigoMunicipio
 * @param {string} entrada.data
 * @param {string | null} entrada.cst CST da tributação regular, usado só na mensagem de erro
 * @param {string | null} entrada.cClassTrib cClassTrib da tributação regular, usado só na mensagem de erro
 * @param {ReturnType<typeof import('../dados/index.js').criarRepositorio>} entrada.dados
 * @param {object | null} [entrada.monofasia] parâmetros da monofasia do tributo, resolvidos na preparação do item
 * @returns {AliquotaSelecionada}
 */
export function selecionarAliquota(entrada: {
    tipoAliquota: string | null;
    tributo: import("./tributos.js").Tributo;
    classificacao: {
        id: number;
    };
    tratamento: {
        inPossuiMonofasia: boolean;
    };
    aliquotaInformada: Decimal | null;
    item: import("./modelo-do-item.js").ItemNormalizado;
    codigoUf: number | null;
    codigoMunicipio: number | null;
    data: string;
    cst: string | null;
    cClassTrib: string | null;
    dados: ReturnType<typeof import("../dados/index.js").criarRepositorio>;
    monofasia?: object | null;
}): AliquotaSelecionada;
export const TIPOS_DE_ALIQUOTA: Readonly<{
    PADRAO: "Padrão";
    REFERENCIA: "Uniforme nacional (referência)";
    UNIFORME_SETORIAL: "Uniforme setorial";
    FIXA: "Fixa";
    SEM_ALIQUOTA: "Sem alíquota";
    COMBINADAS: "Alíquotas Combinadas (Ad Valorem e Ad Rem)";
}>;
export type AliquotaSelecionada = {
    /**
     * fração da alíquota, ou nulo se o tipo não define uma
     */
    valorAliquota: Decimal | null;
    /**
     * a alíquota nominal do item foi a escolhida
     */
    aliquotaInformadaAplicada: boolean;
    /**
     * o valor está em fração e a saída o reapresenta em percentagem
     */
    aliquotaDivididaPorCem: boolean;
    /**
     * variáveis da monofasia, nulas fora do ramo setorial com monofasia
     */
    monofasia: typeof SEM_MONOFASIA;
};
import { Decimal } from '../numerico/index.js';
declare const SEM_MONOFASIA: Readonly<{
    aliquotaAdRemPrincipal: any;
    aliquotaAdRemSecundaria: any;
    variacaoPontoPercentual: any;
    percentualBiocombustivel: any;
    percentualDiferimento: any;
}>;
export {};
