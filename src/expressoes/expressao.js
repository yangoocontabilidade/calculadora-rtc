import { Decimal, arredondarInterno } from '../numerico/index.js';
import { ErroExpressao, analisar, coletarVariaveis } from './analisador.js';

const PRECISAO_ARITMETICA = 34;
const NOME_ISOLADO = /^[A-Za-z_][A-Za-z0-9_]*$/;

export class ErroAvaliacao extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroAvaliacao';
  }
}

function lerVariavel(variaveis, nome) {
  const contem = variaveis instanceof Map ? variaveis.has(nome) : Object.hasOwn(variaveis, nome);
  if (!contem) {
    return { presente: false };
  }
  const valor = variaveis instanceof Map ? variaveis.get(nome) : variaveis[nome];
  return { presente: true, valor };
}

function calcular(no, variaveis) {
  switch (no.tipo) {
    case 'literal':
      return no.valor;
    case 'variavel': {
      const { presente, valor } = lerVariavel(variaveis, no.nome);
      if (!presente) {
        throw new ErroAvaliacao(`Variável não definida: ${no.nome}`);
      }
      if (valor === null || valor === undefined) {
        throw new ErroAvaliacao(`Valor não mapeado corretamente: ${no.nome}`);
      }
      return Decimal.de(valor);
    }
    default: {
      const esquerda = calcular(no.esquerda, variaveis);
      const direita = calcular(no.direita, variaveis);
      switch (no.operador) {
        case '+':
          return esquerda.somar(direita).limitarPrecisao(PRECISAO_ARITMETICA);
        case '-':
          return esquerda.subtrair(direita).limitarPrecisao(PRECISAO_ARITMETICA);
        case '*':
          return esquerda.multiplicar(direita).limitarPrecisao(PRECISAO_ARITMETICA);
        default:
          return esquerda.dividir(direita, PRECISAO_ARITMETICA);
      }
    }
  }
}

/** Expressão aritmética já analisada, pronta para avaliar com diferentes valores de variáveis. */
export class Expressao {
  #arvore;
  #nomeIsolado;

  constructor(texto, arvore) {
    this.texto = texto;
    this.variaveis = Object.freeze([...coletarVariaveis(arvore)]);
    this.#arvore = arvore;
    const aparado = texto.trim();
    this.#nomeIsolado = NOME_ISOLADO.test(aparado) ? aparado : null;
    Object.freeze(this);
  }

  /**
   * Avalia a expressão. O resultado tem escala 8, exceto quando o texto é apenas o nome de
   * uma variável: nesse caso o valor dela é devolvido sem arredondar.
   * @param {Map<string, Decimal | string> | Record<string, Decimal | string>} variaveis
   * @returns {Decimal}
   */
  avaliar(variaveis) {
    if (this.#nomeIsolado !== null) {
      const { presente, valor } = lerVariavel(variaveis, this.#nomeIsolado);
      if (presente) {
        if (valor === null || valor === undefined) {
          throw new ErroAvaliacao(`Valor não mapeado corretamente: ${this.#nomeIsolado}`);
        }
        return Decimal.de(valor);
      }
    }
    return arredondarInterno(calcular(this.#arvore, variaveis));
  }
}

/**
 * Analisa o texto de uma expressão. Se `vocabulario` for informado, nomes fora dele são rejeitados.
 * @param {string} texto
 * @param {{ vocabulario?: ReadonlySet<string> }} [opcoes]
 */
export function compilarExpressao(texto, { vocabulario } = {}) {
  const arvore = analisar(texto);
  const expressao = new Expressao(texto, arvore);
  if (vocabulario !== undefined) {
    const desconhecido = expressao.variaveis.find((nome) => !vocabulario.has(nome));
    if (desconhecido !== undefined) {
      throw new ErroExpressao(`Variável fora do vocabulário: ${desconhecido}`, texto, texto.indexOf(desconhecido));
    }
  }
  return expressao;
}

