/** Falha ao montar os dados de consulta: arquivo ausente, estrutura divergente ou hash incorreto. */
export class ErroCarregamentoDeDados extends Error {
  /** @param {string} mensagem */
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroCarregamentoDeDados';
  }
}
