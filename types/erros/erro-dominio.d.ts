/**
 * Erro de regra de negócio. `excecao` guarda o nome da classe de exceção do sistema oficial
 * que originaria o mesmo erro, chave para o catálogo de códigos, mensagens e tipos de problema.
 */
export class ErroDominio extends Error {
    /**
     * @param {{ excecao: string, mensagem: string, parametros?: Record<string, unknown>, variante?: string }} dados
     *   `parametros` e `variante` registram como a mensagem foi montada, quando o erro vem da fábrica do catálogo.
     */
    constructor({ excecao, mensagem, parametros, variante }: {
        excecao: string;
        mensagem: string;
        parametros?: Record<string, unknown>;
        variante?: string;
    });
    excecao: string;
    parametros: Record<string, unknown>;
    variante: string;
}
