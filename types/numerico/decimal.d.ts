export class ErroAritmetico extends Error {
    constructor(mensagem: any);
}
/**
 * Número decimal exato, imutável, representado por um inteiro sem escala e uma escala,
 * o mesmo modelo do BigDecimal. A escala acompanha cada valor porque ela é observável
 * na forma textual usada pela memória de cálculo.
 */
export class Decimal {
    /**
     * Converte texto, bigint, número ou outro Decimal. Números são aceitos por conveniência
     * e limitados a 15 dígitos significativos; valores maiores devem ser informados como texto.
     * @param {string | bigint | number | Decimal} entrada
     */
    static de(entrada: string | bigint | number | Decimal): Decimal;
    static "__#1@#deTexto"(texto: any): Decimal;
    static "__#1@#deNumero"(numero: any): Decimal;
    /** Soma exata de uma sequência de valores, começando por zero. */
    static somar(valores: any): Decimal;
    static "__#1@#alinhar"(a: any, b: any): (number | bigint)[];
    static "__#1@#exigirDivisorNaoNulo"(divisor: any): void;
    static ZERO: Decimal;
    static UM: Decimal;
    static CEM: Decimal;
    /**
     * @param {bigint} valorNaoEscalado
     * @param {number} escala
     */
    constructor(valorNaoEscalado: bigint, escala: number);
    get valorNaoEscalado(): bigint;
    get escala(): number;
    sinal(): 0 | 1 | -1;
    ehZero(): boolean;
    negar(): Decimal;
    somar(outro: any): Decimal;
    subtrair(outro: any): Decimal;
    multiplicar(outro: any): Decimal;
    /** Muda a escala; ao reduzir, arredonda para o mais próximo com empate para o par. */
    arredondar(novaEscala: any): Decimal;
    /** Limita a quantidade de dígitos significativos, arredondando com empate para o par. */
    limitarPrecisao(precisao: any): this;
    /** Divisão cujo resultado tem exatamente a escala informada, com empate para o par. */
    dividirComEscala(divisor: any, escala: any): Decimal;
    /**
     * Divisão com número fixo de dígitos significativos e empate para o par. Quando o quociente
     * é exato, a escala é a menor possível sem ficar abaixo da diferença entre as escalas dos operandos;
     * quando não é, o resultado tem exatamente `precisao` dígitos.
     */
    dividir(divisor: any, precisao?: number): Decimal;
    /** Comparação numérica, insensível à escala. */
    comparar(outro: any): 0 | 1 | -1;
    /** Igualdade numérica, insensível à escala. */
    igual(outro: any): boolean;
    /** Igualdade de valor e de escala. */
    identico(outro: any): boolean;
    removerZerosDireita(): Decimal;
    /** Desloca a vírgula; a escala resultante nunca fica negativa. */
    deslocarVirgulaDireita(casas: any): Decimal;
    /** Parte inteira, truncada em direção a zero. */
    paraInteiro(): bigint;
    /** Forma textual sem notação científica. */
    paraTextoPlano(): string;
    /** Forma textual com a mesma regra de notação científica do BigDecimal (por exemplo, 0E-8). */
    paraTexto(): string;
    toString(): string;
    #private;
}
