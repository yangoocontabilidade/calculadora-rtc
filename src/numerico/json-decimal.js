import { Decimal } from './decimal.js';

/**
 * Leitura de JSON em que cada número vira `Decimal` com a escala escrita no texto (`2.50` mantém
 * duas casas). O `JSON.parse` nativo só expõe o texto do número nos ambientes que implementam o
 * acesso ao texto de origem; nos demais é usado o analisador próprio deste módulo, que segue a
 * mesma gramática.
 */

export class ErroJson extends SyntaxError {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroJson';
  }
}

const NUMERO = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
const ESPACOS = /[ \t\n\r]*/y;
const ESCAPES = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };

function definir(objeto, chave, valor) {
  Object.defineProperty(objeto, chave, { value: valor, enumerable: true, writable: true, configurable: true });
}

class Analisador {
  #texto;
  #posicao = 0;

  constructor(texto) {
    this.#texto = texto;
  }

  analisar() {
    const valor = this.#valor();
    this.#espacos();
    if (this.#posicao < this.#texto.length) this.#falhar('conteúdo após o fim do documento');
    return valor;
  }

  #falhar(motivo) {
    throw new ErroJson(`JSON inválido na posição ${this.#posicao}: ${motivo}`);
  }

  #espacos() {
    ESPACOS.lastIndex = this.#posicao;
    ESPACOS.exec(this.#texto);
    this.#posicao = ESPACOS.lastIndex;
  }

  #consumir(esperado) {
    if (this.#texto.startsWith(esperado, this.#posicao)) {
      this.#posicao += esperado.length;
      return true;
    }
    return false;
  }

  #valor() {
    this.#espacos();
    const caractere = this.#texto[this.#posicao];
    if (caractere === '{') return this.#objeto();
    if (caractere === '[') return this.#lista();
    if (caractere === '"') return this.#cadeia();
    if (this.#consumir('true')) return true;
    if (this.#consumir('false')) return false;
    if (this.#consumir('null')) return null;
    return this.#numero();
  }

  #objeto() {
    this.#posicao += 1;
    const objeto = {};
    this.#espacos();
    if (this.#consumir('}')) return objeto;
    do {
      this.#espacos();
      if (this.#texto[this.#posicao] !== '"') this.#falhar('nome de campo esperado');
      const chave = this.#cadeia();
      this.#espacos();
      if (!this.#consumir(':')) this.#falhar('":" esperado');
      definir(objeto, chave, this.#valor());
      this.#espacos();
    } while (this.#consumir(','));
    if (!this.#consumir('}')) this.#falhar('"," ou "}" esperado');
    return objeto;
  }

  #lista() {
    this.#posicao += 1;
    const lista = [];
    this.#espacos();
    if (this.#consumir(']')) return lista;
    do {
      lista.push(this.#valor());
      this.#espacos();
    } while (this.#consumir(','));
    if (!this.#consumir(']')) this.#falhar('"," ou "]" esperado');
    return lista;
  }

  #cadeia() {
    this.#posicao += 1;
    let resultado = '';
    for (;;) {
      const caractere = this.#texto[this.#posicao];
      if (caractere === undefined) this.#falhar('texto sem aspas de fechamento');
      if (caractere === '"') {
        this.#posicao += 1;
        return resultado;
      }
      if (caractere < ' ') this.#falhar('caractere de controle dentro de texto');
      if (caractere !== '\\') {
        resultado += caractere;
        this.#posicao += 1;
        continue;
      }
      const escape = this.#texto[this.#posicao + 1];
      if (escape === 'u') {
        const hexadecimal = this.#texto.slice(this.#posicao + 2, this.#posicao + 6);
        if (!/^[0-9a-fA-F]{4}$/.test(hexadecimal)) this.#falhar('escape \\u inválido');
        resultado += String.fromCharCode(parseInt(hexadecimal, 16));
        this.#posicao += 6;
      } else if (escape !== undefined && Object.hasOwn(ESCAPES, escape)) {
        resultado += ESCAPES[escape];
        this.#posicao += 2;
      } else {
        this.#falhar('escape inválido');
      }
    }
  }

  #numero() {
    NUMERO.lastIndex = this.#posicao;
    const encontrado = NUMERO.exec(this.#texto);
    if (encontrado === null) this.#falhar('valor esperado');
    this.#posicao = NUMERO.lastIndex;
    return Decimal.de(encontrado[0]);
  }
}

/** Lê JSON com o analisador próprio, sem depender do texto de origem do `JSON.parse`. */
export function analisarJsonDecimal(texto) {
  return new Analisador(texto).analisar();
}

function lerComTextoDeOrigem(texto) {
  return JSON.parse(texto, (_chave, valor, contexto) => (typeof valor === 'number' ? Decimal.de(contexto.source) : valor));
}

const TEXTO_DE_ORIGEM_DISPONIVEL = (() => {
  try {
    return JSON.parse('[1.0]', (_chave, valor, contexto) => contexto?.source ?? valor)[0] === '1.0';
  } catch {
    return false;
  }
})();

/**
 * @param {string} texto documento JSON
 * @returns {any} valor lido, com números como `Decimal`
 * @throws {SyntaxError} documento malformado
 */
export function lerJsonDecimal(texto) {
  return TEXTO_DE_ORIGEM_DISPONIVEL ? lerComTextoDeOrigem(texto) : analisarJsonDecimal(texto);
}
