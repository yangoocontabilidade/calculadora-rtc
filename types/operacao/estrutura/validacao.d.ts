/**
 * Validador de estrutura da operação, equivalente às anotações de validação da entrada do
 * original.
 *
 * @param {{ mensagens?: Record<string, string> }} [opcoes] tabela de textos; o padrão é português do Brasil
 * @returns {{ validarOperacao: (operacao: object) => import('../../validacao/validador.js').Violacao[],
 *   validarItem: (item: object) => import('../../validacao/validador.js').Violacao[] }}
 */
export function criarValidadorDeEstrutura({ mensagens }?: {
    mensagens?: Record<string, string>;
}): {
    validarOperacao: (operacao: object) => import("../../validacao/validador.js").Violacao[];
    validarItem: (item: object) => import("../../validacao/validador.js").Violacao[];
};
/** Violações da operação inteira, itens incluídos (`itens[0].cst`), com os textos padrão. */
export function validarEstruturaDaOperacao(operacao: any): import("../../validacao/validador.js").Violacao[];
export { textoDoValorRejeitado } from "../../validacao/index.js";
