const PRECISAO_DIVISAO_PADRAO = 34;
const DIGITOS_SIGNIFICATIVOS_NUMBER = 15;
const FORMATO_TEXTO = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/;

export class ErroAritmetico extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroAritmetico';
  }
}

const potenciaDeDez = (expoente) => 10n ** BigInt(expoente);
const absoluto = (valor) => (valor < 0n ? -valor : valor);
const contarDigitos = (valor) => absoluto(valor).toString().length;

/** Divisão inteira que arredonda o quociente para o inteiro mais próximo, com empate para o par. */
function dividirMeioParaPar(numerador, denominador) {
  let quociente = numerador / denominador;
  const resto = numerador % denominador;
  if (resto === 0n) {
    return quociente;
  }
  const dobroDoResto = absoluto(resto) * 2n;
  const modulo = absoluto(denominador);
  const sentido = numerador < 0n !== denominador < 0n ? -1n : 1n;
  if (dobroDoResto > modulo || (dobroDoResto === modulo && quociente % 2n !== 0n)) {
    quociente += sentido;
  }
  return quociente;
}

/**
 * Número decimal exato, imutável, representado por um inteiro sem escala e uma escala,
 * o mesmo modelo do BigDecimal. A escala acompanha cada valor porque ela é observável
 * na forma textual usada pela memória de cálculo.
 */
export class Decimal {
  #valor;
  #escala;

  /**
   * @param {bigint} valorNaoEscalado
   * @param {number} escala
   */
  constructor(valorNaoEscalado, escala) {
    if (typeof valorNaoEscalado !== 'bigint' || !Number.isSafeInteger(escala)) {
      throw new ErroAritmetico('Decimal exige um bigint e uma escala inteira');
    }
    this.#valor = valorNaoEscalado;
    this.#escala = escala;
    Object.freeze(this);
  }

  get valorNaoEscalado() {
    return this.#valor;
  }

  get escala() {
    return this.#escala;
  }

  /**
   * Converte texto, bigint, número ou outro Decimal. Números são aceitos por conveniência
   * e limitados a 15 dígitos significativos; valores maiores devem ser informados como texto.
   * @param {string | bigint | number | Decimal} entrada
   */
  static de(entrada) {
    if (entrada instanceof Decimal) {
      return entrada;
    }
    switch (typeof entrada) {
      case 'string':
        return Decimal.#deTexto(entrada);
      case 'bigint':
        return new Decimal(entrada, 0);
      case 'number':
        return Decimal.#deNumero(entrada);
      default:
        throw new ErroAritmetico(`Tipo não suportado para decimal: ${typeof entrada}`);
    }
  }

  static #deTexto(texto) {
    const partes = FORMATO_TEXTO.exec(texto);
    if (partes === null) {
      throw new ErroAritmetico(`Texto decimal inválido: "${texto}"`);
    }
    const [, sinal, inteiro, fracao = '', expoente] = partes;
    if (inteiro === '' && fracao === '') {
      throw new ErroAritmetico(`Texto decimal inválido: "${texto}"`);
    }
    const magnitude = BigInt(inteiro + fracao);
    const escala = fracao.length - (expoente === undefined ? 0 : parseInt(expoente, 10));
    return new Decimal(sinal === '-' ? -magnitude : magnitude, escala);
  }

  static #deNumero(numero) {
    if (!Number.isFinite(numero)) {
      throw new ErroAritmetico(`Número não finito: ${numero}`);
    }
    const decimal = Decimal.#deTexto(String(numero));
    const significativos = contarDigitos(decimal.removerZerosDireita().valorNaoEscalado);
    if (significativos > DIGITOS_SIGNIFICATIVOS_NUMBER) {
      throw new ErroAritmetico(
        `Número com mais de ${DIGITOS_SIGNIFICATIVOS_NUMBER} dígitos significativos; informe o valor como texto`,
      );
    }
    return decimal;
  }

  /** Soma exata de uma sequência de valores, começando por zero. */
  static somar(valores) {
    let total = Decimal.ZERO;
    for (const valor of valores) {
      total = total.somar(valor);
    }
    return total;
  }

  sinal() {
    if (this.#valor === 0n) {
      return 0;
    }
    return this.#valor < 0n ? -1 : 1;
  }

  ehZero() {
    return this.#valor === 0n;
  }

  negar() {
    return new Decimal(-this.#valor, this.#escala);
  }

  somar(outro) {
    const [a, b, escala] = Decimal.#alinhar(this, Decimal.de(outro));
    return new Decimal(a + b, escala);
  }

  subtrair(outro) {
    const [a, b, escala] = Decimal.#alinhar(this, Decimal.de(outro));
    return new Decimal(a - b, escala);
  }

  multiplicar(outro) {
    const fator = Decimal.de(outro);
    return new Decimal(this.#valor * fator.#valor, this.#escala + fator.#escala);
  }

  /** Muda a escala; ao reduzir, arredonda para o mais próximo com empate para o par. */
  arredondar(novaEscala) {
    if (novaEscala === this.#escala) {
      return this;
    }
    if (novaEscala > this.#escala) {
      return new Decimal(this.#valor * potenciaDeDez(novaEscala - this.#escala), novaEscala);
    }
    const divisor = potenciaDeDez(this.#escala - novaEscala);
    return new Decimal(dividirMeioParaPar(this.#valor, divisor), novaEscala);
  }

  /** Limita a quantidade de dígitos significativos, arredondando com empate para o par. */
  limitarPrecisao(precisao) {
    let resultado = this;
    while (contarDigitos(resultado.#valor) > precisao) {
      const excesso = contarDigitos(resultado.#valor) - precisao;
      resultado = resultado.arredondar(resultado.#escala - excesso);
    }
    return resultado;
  }

  /** Divisão cujo resultado tem exatamente a escala informada, com empate para o par. */
  dividirComEscala(divisor, escala) {
    const denominador = Decimal.de(divisor);
    Decimal.#exigirDivisorNaoNulo(denominador);
    const expoente = escala + denominador.#escala - this.#escala;
    const numerador = expoente >= 0 ? this.#valor * potenciaDeDez(expoente) : this.#valor;
    const base = expoente >= 0 ? denominador.#valor : denominador.#valor * potenciaDeDez(-expoente);
    return new Decimal(dividirMeioParaPar(numerador, base), escala);
  }

  /**
   * Divisão com número fixo de dígitos significativos e empate para o par. Quando o quociente
   * é exato, a escala é a menor possível sem ficar abaixo da diferença entre as escalas dos operandos;
   * quando não é, o resultado tem exatamente `precisao` dígitos.
   */
  dividir(divisor, precisao = PRECISAO_DIVISAO_PADRAO) {
    const denominador = Decimal.de(divisor);
    Decimal.#exigirDivisorNaoNulo(denominador);
    const escalaPreferida = this.#escala - denominador.#escala;
    if (this.#valor === 0n) {
      return new Decimal(0n, escalaPreferida);
    }

    const dividendo = absoluto(this.#valor);
    const divisorAbs = absoluto(denominador.#valor);
    const negativo = this.#valor < 0n !== denominador.#valor < 0n;

    // Dígitos extras garantem pelo menos dois dígitos descartáveis para decidir o arredondamento.
    const deslocamento = precisao - (contarDigitos(dividendo) - contarDigitos(divisorAbs)) + 2;
    const numerador = deslocamento >= 0 ? dividendo * potenciaDeDez(deslocamento) : dividendo;
    const base = deslocamento >= 0 ? divisorAbs : divisorAbs * potenciaDeDez(-deslocamento);

    const quociente = numerador / base;
    const restoDaDivisao = numerador % base;
    const descartados = contarDigitos(quociente) - precisao;
    const corte = potenciaDeDez(descartados);
    let mantido = quociente / corte;
    const restoDescartado = quociente % corte;
    const metade = corte / 2n;
    const exato = restoDaDivisao === 0n && restoDescartado === 0n;

    if (
      restoDescartado > metade ||
      (restoDescartado === metade && (restoDaDivisao !== 0n || mantido % 2n !== 0n))
    ) {
      mantido += 1n;
    }

    let escala = deslocamento + this.#escala - denominador.#escala - descartados;
    if (contarDigitos(mantido) > precisao) {
      mantido /= 10n;
      escala -= 1;
    }
    if (exato) {
      while (escala > escalaPreferida && mantido % 10n === 0n) {
        mantido /= 10n;
        escala -= 1;
      }
    }
    return new Decimal(negativo ? -mantido : mantido, escala);
  }

  /** Comparação numérica, insensível à escala. */
  comparar(outro) {
    const [a, b] = Decimal.#alinhar(this, Decimal.de(outro));
    if (a === b) {
      return 0;
    }
    return a < b ? -1 : 1;
  }

  /** Igualdade numérica, insensível à escala. */
  igual(outro) {
    return this.comparar(outro) === 0;
  }

  /** Igualdade de valor e de escala. */
  identico(outro) {
    return outro instanceof Decimal && outro.#valor === this.#valor && outro.#escala === this.#escala;
  }

  removerZerosDireita() {
    if (this.#valor === 0n) {
      return Decimal.ZERO;
    }
    let valor = this.#valor;
    let escala = this.#escala;
    while (valor % 10n === 0n) {
      valor /= 10n;
      escala -= 1;
    }
    return new Decimal(valor, escala);
  }

  /** Desloca a vírgula; a escala resultante nunca fica negativa. */
  deslocarVirgulaDireita(casas) {
    const novaEscala = this.#escala - casas;
    if (novaEscala >= 0) {
      return new Decimal(this.#valor, novaEscala);
    }
    return new Decimal(this.#valor * potenciaDeDez(-novaEscala), 0);
  }

  /** Parte inteira, truncada em direção a zero. */
  paraInteiro() {
    if (this.#escala <= 0) {
      return this.#valor * potenciaDeDez(-this.#escala);
    }
    return this.#valor / potenciaDeDez(this.#escala);
  }

  /** Forma textual sem notação científica. */
  paraTextoPlano() {
    const digitos = absoluto(this.#valor).toString();
    const sinal = this.#valor < 0n ? '-' : '';
    if (this.#escala <= 0) {
      return this.#valor === 0n ? '0' : sinal + digitos + '0'.repeat(-this.#escala);
    }
    if (digitos.length > this.#escala) {
      const corte = digitos.length - this.#escala;
      return `${sinal}${digitos.slice(0, corte)}.${digitos.slice(corte)}`;
    }
    return `${sinal}0.${'0'.repeat(this.#escala - digitos.length)}${digitos}`;
  }

  /** Forma textual com a mesma regra de notação científica do BigDecimal (por exemplo, 0E-8). */
  paraTexto() {
    if (this.#escala === 0) {
      return this.#valor.toString();
    }
    const digitos = absoluto(this.#valor).toString();
    const expoenteAjustado = digitos.length - 1 - this.#escala;
    if (this.#escala > 0 && expoenteAjustado >= -6) {
      return this.paraTextoPlano();
    }
    const sinal = this.#valor < 0n ? '-' : '';
    const mantissa = digitos.length > 1 ? `${digitos[0]}.${digitos.slice(1)}` : digitos;
    const expoente = expoenteAjustado > 0 ? `+${expoenteAjustado}` : `${expoenteAjustado}`;
    return `${sinal}${mantissa}E${expoente}`;
  }

  toString() {
    return this.paraTexto();
  }

  static #alinhar(a, b) {
    const escala = Math.max(a.#escala, b.#escala);
    return [
      a.#valor * potenciaDeDez(escala - a.#escala),
      b.#valor * potenciaDeDez(escala - b.#escala),
      escala,
    ];
  }

  static #exigirDivisorNaoNulo(divisor) {
    if (divisor.#valor === 0n) {
      throw new ErroAritmetico('Division by zero');
    }
  }

  static ZERO = new Decimal(0n, 0);
  static UM = new Decimal(1n, 0);
  static CEM = new Decimal(100n, 0);
}
