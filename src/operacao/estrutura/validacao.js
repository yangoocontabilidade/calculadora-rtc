import { MENSAGENS_PT_BR, validarPorModelo } from '../../validacao/index.js';
import { MODELOS } from './regras.js';

export { textoDoValorRejeitado } from '../../validacao/index.js';

/**
 * Validador de estrutura da operação, equivalente às anotações de validação da entrada do
 * original.
 *
 * @param {{ mensagens?: Record<string, string> }} [opcoes] tabela de textos; o padrão é português do Brasil
 * @returns {{ validarOperacao: (operacao: object) => import('../../validacao/validador.js').Violacao[],
 *   validarItem: (item: object) => import('../../validacao/validador.js').Violacao[] }}
 */
export function criarValidadorDeEstrutura({ mensagens = MENSAGENS_PT_BR } = {}) {
  return {
    validarOperacao: (operacao) => validarPorModelo(MODELOS, 'OperacaoInput', operacao, { mensagens }),
    validarItem: (item) => validarPorModelo(MODELOS, 'ItemOperacaoInput', item, { mensagens }),
  };
}

/** Violações da operação inteira, itens incluídos (`itens[0].cst`), com os textos padrão. */
export function validarEstruturaDaOperacao(operacao) {
  return criarValidadorDeEstrutura().validarOperacao(operacao);
}
