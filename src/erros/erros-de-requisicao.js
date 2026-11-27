/** Erro de leitura da entrada, equivalente ao corpo de requisição ilegível do original. */
export class ErroLeituraEntrada extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroLeituraEntrada';
  }
}

/**
 * Violações de estrutura da entrada no modo normal, equivalentes à falha de validação dos
 * argumentos do original.
 */
export class ErroEstruturaEntrada extends Error {
  /** @param {{ anotacao: string, campo: string, mensagem: string, valorRejeitado?: unknown }[]} violacoes */
  constructor(violacoes) {
    super('Um ou mais campos são inválidos');
    this.name = 'ErroEstruturaEntrada';
    this.violacoes = Object.freeze([...violacoes]);
  }
}

/** Parâmetro obrigatório da requisição não informado (ou vazio). */
export class ErroParametroAusente extends Error {
  /** @param {string} parametro */
  constructor(parametro) {
    super(`Required parameter '${parametro}' is not present.`);
    this.name = 'ErroParametroAusente';
    this.parametro = parametro;
  }
}

/** Parâmetro da requisição que não pode ser convertido para o tipo esperado. */
export class ErroParametroInvalido extends Error {
  /**
   * @param {string} propriedade
   * @param {unknown} valor
   */
  constructor(propriedade, valor) {
    super(`Parâmetro inválido [${propriedade}: ${valor}] `);
    this.name = 'ErroParametroInvalido';
    this.propriedade = propriedade;
    this.valor = valor;
  }
}
