/** Cópia do item com os valores padrão de quantidade e unidade; a entrada não é alterada. */
export function normalizarItem(item: any): any;
/**
 * Bases derivadas dos componentes do grupo gComponentesBC. Com Imposto Seletivo, as duas bases
 * são conciliadas; a calculadora oficial concilia só a do Imposto Seletivo e deixa a de CBS e IBS
 * sem o valor da mercadoria.
 */
export function validarBaseCalculoComComponentes(operacao: any, item: any): void;
/** Base informada diretamente: obrigatória sem Imposto Seletivo e conferida contra ele quando há. */
export function validarBaseCalculoLegado(item: any): void;
/**
 * Confere que o item não traz NCM e NBS ao mesmo tempo e que o código informado existe na data.
 *
 * @param {{ ncm?: string | null, nbs?: string | null }} item
 * @param {string} data yyyy-MM-dd
 * @param {object} dados repositório
 */
export function validarNcmNbs({ ncm, nbs }: {
    ncm?: string | null;
    nbs?: string | null;
}, data: string, dados: object): void;
/**
 * Alíquotas gerais aplicáveis ao item. A partir de 2027, os componentes que a entrada não traz
 * em `aliquotasNominais` são preenchidos com a lei do ente, a alíquota oficial ou a projeção,
 * nessa ordem; os informados prevalecem. Até 2026 a entrada não é alterada, porque as alíquotas
 * vêm das tabelas oficiais, e o resultado só registra quais foram aplicadas.
 *
 * @returns {{ item: object, aliquotasAplicadas: Record<string, import('../aliquotas/resolvedor.js').AliquotaResolvida> | null, simulado: boolean }}
 */
export function completarAliquotasNominais(item: any, local: any, dados: any): {
    item: object;
    aliquotasAplicadas: Record<string, import("../aliquotas/resolvedor.js").AliquotaResolvida> | null;
    simulado: boolean;
};
/** Proibidas até 2026; a partir de 2027, obrigatórias para CBS e IBS quando o CST exige o grupo IBS/CBS. */
export function validarAliquotasNominais(item: any, data: any, dados: any, { exigir }?: {
    exigir?: boolean;
}): void;
/**
 * Alíquotas do Imposto Seletivo informadas, do cadastro ou, quando o item traz o grupo do imposto,
 * automáticas pelo NCM; nulo quando nenhuma se aplica. `origem` indica de onde a alíquota veio.
 */
export function analisarAliquotaImpostoSeletivo(item: any, data: any, dados: any): {
    aliquotaAdValorem: any;
    aliquotaAdRem: any;
    unidadeMedida: any;
    origem: Readonly<{
        situacao: "INFORMADA";
        fundamentacao: "Alíquota informada na entrada";
        fonte: any;
    }>;
};
/**
 * Quantidade e unidade exigidas pela alíquota ad rem do Imposto Seletivo e quantidade do item
 * maior que zero.
 *
 * @param {object} item item normalizado
 * @param {{ aliquotaAdRem: import('../numerico/index.js').Decimal | null }} aliquotaImpostoSeletivo
 */
export function validarQuantidadeEUnidade(item: object, aliquotaImpostoSeletivo: {
    aliquotaAdRem: import("../numerico/index.js").Decimal | null;
}): void;
/**
 * Vínculos de tratamento e classificação que calculam o item, com a alíquota do Imposto Seletivo.
 *
 * @returns {{
 *   tratamentoClassificacaoCbsIbs: object,
 *   tratamentoClassificacaoImpostoSeletivo: object | null,
 *   tratamentoClassificacaoCbsIbsDesoneracao: object | null,
 *   aliquotaImpostoSeletivo: { aliquotaAdValorem: Decimal | null, aliquotaAdRem: Decimal | null, unidadeMedida: string | null } | null,
 *   temDesoneracao: boolean,
 * }}
 */
export function obterTratamentoClassificacao(contexto: any): {
    tratamentoClassificacaoCbsIbs: object;
    tratamentoClassificacaoImpostoSeletivo: object | null;
    tratamentoClassificacaoCbsIbsDesoneracao: object | null;
    aliquotaImpostoSeletivo: {
        aliquotaAdValorem: Decimal | null;
        aliquotaAdRem: Decimal | null;
        unidadeMedida: string | null;
    } | null;
    temDesoneracao: boolean;
};
/**
 * Item preparado para o cálculo dos tributos.
 * @typedef {object} ItemPreparado
 * @property {import('../calculo/modelo-do-item.js').ItemNormalizado & { numero: number | null }} item
 * @property {string} data
 * @property {number | null} codigoMunicipio
 * @property {number} codigoUf
 * @property {number | null} tpEnteGov
 * @property {Decimal} pRedutor
 * @property {ReturnType<typeof obterTratamentoClassificacao>} tratamentoClassificacao
 */
/**
 * Normaliza e valida o item na ordem do original e resolve os vínculos de cálculo.
 *
 * @param {object} contexto
 * @param {import('./entrada.js').OperacaoDeEntrada} contexto.operacao operação com a UF já resolvida
 * @param {import('./entrada.js').ItemDeEntrada} contexto.item
 * @param {string} contexto.data
 * @param {object | null} contexto.tipoDfe tipo de documento resolvido do tpDoc
 * @param {ReturnType<typeof import('../dados/index.js').criarRepositorio>} contexto.dados
 * @returns {ItemPreparado}
 */
export function prepararItem({ operacao, item: entrada, data, tipoDfe, dados }: {
    operacao: import("./entrada.js").OperacaoDeEntrada;
    item: import("./entrada.js").ItemDeEntrada;
    data: string;
    tipoDfe: object | null;
    dados: ReturnType<typeof import("../dados/index.js").criarRepositorio>;
}): ItemPreparado;
/** A partir deste ano as alíquotas nominais são exigidas e a incidência do Imposto Seletivo vem do cadastro. */
export const ANO_DAS_ALIQUOTAS_NOMINAIS: 2027;
/**
 * Item preparado para o cálculo dos tributos.
 */
export type ItemPreparado = {
    item: import("../calculo/modelo-do-item.js").ItemNormalizado & {
        numero: number | null;
    };
    data: string;
    codigoMunicipio: number | null;
    codigoUf: number;
    tpEnteGov: number | null;
    pRedutor: Decimal;
    tratamentoClassificacao: ReturnType<typeof obterTratamentoClassificacao>;
};
import { Decimal } from '../numerico/index.js';
