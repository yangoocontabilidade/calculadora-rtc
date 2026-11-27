import { Decimal } from '../numerico/index.js';

export class ErroExpressao extends Error {
  constructor(mensagem, texto, posicao) {
    super(`${mensagem} (posição ${posicao} de "${texto}")`);
    this.name = 'ErroExpressao';
    this.texto = texto;
    this.posicao = posicao;
  }
}

const ESPACOS = /\s/;
const DIGITO = /[0-9]/;
const INICIO_DE_NOME = /[A-Za-z_]/;
const PARTE_DE_NOME = /[A-Za-z0-9_]/;
const OPERADORES = new Set(['+', '-', '*', '/']);

function tokenizar(texto) {
  const tokens = [];
  let i = 0;
  while (i < texto.length) {
    const caractere = texto[i];
    if (ESPACOS.test(caractere)) {
      i += 1;
    } else if (OPERADORES.has(caractere) || caractere === '(' || caractere === ')') {
      tokens.push({ tipo: caractere, posicao: i });
      i += 1;
    } else if (DIGITO.test(caractere)) {
      const inicio = i;
      while (i < texto.length && DIGITO.test(texto[i])) {
        i += 1;
      }
      if (texto[i] === '.') {
        i += 1;
        if (!DIGITO.test(texto[i] ?? '')) {
          throw new ErroExpressao('Número decimal sem dígitos após o ponto', texto, i);
        }
        while (i < texto.length && DIGITO.test(texto[i])) {
          i += 1;
        }
      }
      if (INICIO_DE_NOME.test(texto[i] ?? '')) {
        throw new ErroExpressao('Número seguido de letra', texto, i);
      }
      tokens.push({ tipo: 'numero', texto: texto.slice(inicio, i), posicao: inicio });
    } else if (INICIO_DE_NOME.test(caractere)) {
      const inicio = i;
      while (i < texto.length && PARTE_DE_NOME.test(texto[i])) {
        i += 1;
      }
      tokens.push({ tipo: 'nome', texto: texto.slice(inicio, i), posicao: inicio });
    } else {
      throw new ErroExpressao(`Símbolo não suportado "${caractere}"`, texto, i);
    }
  }
  return tokens;
}

/**
 * Converte o texto em uma árvore imutável. Gramática:
 *   soma  = termo { ("+" | "-") termo }
 *   termo = fator { ("*" | "/") fator }
 *   fator = número | nome | "(" soma ")"
 * Negação unária, comparações, funções e outros operadores não fazem parte da gramática.
 */
export function analisar(texto) {
  const tokens = tokenizar(texto);
  let atual = 0;

  const espiar = () => tokens[atual];
  const consumir = () => tokens[atual++];

  function analisarSoma() {
    let esquerda = analisarTermo();
    while (espiar()?.tipo === '+' || espiar()?.tipo === '-') {
      const operador = consumir().tipo;
      esquerda = no({ tipo: 'binario', operador, esquerda, direita: analisarTermo() });
    }
    return esquerda;
  }

  function analisarTermo() {
    let esquerda = analisarFator();
    while (espiar()?.tipo === '*' || espiar()?.tipo === '/') {
      const operador = consumir().tipo;
      esquerda = no({ tipo: 'binario', operador, esquerda, direita: analisarFator() });
    }
    return esquerda;
  }

  function analisarFator() {
    const token = consumir();
    if (token === undefined) {
      throw new ErroExpressao('Expressão incompleta', texto, texto.length);
    }
    switch (token.tipo) {
      case 'numero':
        return no({ tipo: 'literal', valor: Decimal.de(token.texto) });
      case 'nome':
        return no({ tipo: 'variavel', nome: token.texto });
      case '(': {
        const interno = analisarSoma();
        if (consumir()?.tipo !== ')') {
          throw new ErroExpressao('Parêntese não fechado', texto, token.posicao);
        }
        return interno;
      }
      default:
        throw new ErroExpressao(`Símbolo inesperado "${token.tipo}"`, texto, token.posicao);
    }
  }

  const arvore = analisarSoma();
  if (atual < tokens.length) {
    throw new ErroExpressao(`Símbolo inesperado "${tokens[atual].tipo}"`, texto, tokens[atual].posicao);
  }
  return arvore;
}

const no = (valor) => Object.freeze(valor);

/** Nomes de variáveis citados na árvore, sem repetição. */
export function coletarVariaveis(arvore, nomes = new Set()) {
  if (arvore.tipo === 'variavel') {
    nomes.add(arvore.nome);
  } else if (arvore.tipo === 'binario') {
    coletarVariaveis(arvore.esquerda, nomes);
    coletarVariaveis(arvore.direita, nomes);
  }
  return nomes;
}
