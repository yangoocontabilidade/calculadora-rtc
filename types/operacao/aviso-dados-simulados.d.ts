/**
 * Aviso de dados simulados da operação, ou nulo, conforme os casos documentados para o cabeçalho
 * `x-warning-dados-simulados`. A partir de 2027 o caso depende do conteúdo: alíquotas informadas
 * pelo usuário (6), compra governamental com Imposto Seletivo (4), Imposto Seletivo (3), compra
 * governamental (2) ou caso geral (1). A calculadora oficial devolve 6 para qualquer operação a
 * partir de 2027 e não detecta compra governamental.
 *
 * @param {import('./entrada.js').OperacaoDeEntrada} operacao
 * @returns {number | null}
 */
export function avisoDeDadosSimulados(operacao: import("./entrada.js").OperacaoDeEntrada): number | null;
/** Valores do aviso de dados simulados, como no cabeçalho de resposta do original. */
export const AVISOS_DE_DADOS_SIMULADOS: Readonly<{
    CASO_GERAL: 1;
    CASO_COMPRAS_GOVERNAMENTAIS: 2;
    CASO_IMPOSTO_SELETIVO: 3;
    CASO_COMPRAS_GOVERNAMENTAIS_IS: 4;
    CASO_ALIQUOTAS_FICTICIAS: 5;
    CASO_CALCULOS_SIMULADOS: 6;
}>;
