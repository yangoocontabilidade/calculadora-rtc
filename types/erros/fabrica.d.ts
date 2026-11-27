/**
 * Nomes dos parâmetros que a mensagem de uma exceção exige.
 * @param {string} nomeDaExcecao
 * @param {string} [variante]
 * @returns {string[]}
 */
export function parametrosExigidos(nomeDaExcecao: string, variante?: string): string[];
/**
 * Cria o erro de domínio equivalente a uma exceção do sistema oficial, com a mensagem montada
 * como o original a monta.
 * @param {string} nomeDaExcecao Nome exato da classe, como em `ENTRADAS`.
 * @param {Record<string, unknown>} [parametros] Valores dos parâmetros nomeados da mensagem.
 * @param {{ variante?: string }} [opcoes] Variante da mensagem, para classes com mais de um construtor.
 * @returns {ErroDominio}
 */
export function criarErro(nomeDaExcecao: string, parametros?: Record<string, unknown>, { variante }?: {
    variante?: string;
}): ErroDominio;
import { ErroDominio } from './erro-dominio.js';
