import { Decimal } from '../numerico/index.js';
import { MENSAGENS_PT_BR, mensagemDaRegra } from './mensagens.js';

/**
 * Violação de uma regra de estrutura, como o provedor de validação do original a relata.
 * @typedef {object} Violacao
 * @property {string} anotacao nome da regra violada (por exemplo `NotNull`)
 * @property {string} campo caminho da propriedade (por exemplo `itens[0].cst`)
 * @property {string} mensagem
 * @property {unknown} [valorRejeitado]
 */

/**
 * Campo de um modelo: as regras, na ordem de declaração, e, quando for o caso, o modelo validado
 * em cascata (`tipo`) ou o modelo de cada elemento de uma lista (`lista`).
 * @typedef {{ campo: string, regras: object[], tipo?: string, lista?: string }} CampoDoModelo
 */

const ausente = (valor) => valor === null || valor === undefined;
const quantidadeDeDigitos = (valor) => (valor < 0n ? -valor : valor).toString().length;

function comoDecimal(valor) {
  if (valor instanceof Decimal) return valor;
  if (typeof valor === 'number') return Decimal.de(Number.isInteger(valor) ? BigInt(valor) : String(valor));
  return Decimal.de(valor);
}

/** O texto tem algum caractere acima do espaço, como o `trim` do Java considera. */
const temConteudo = (texto) => [...texto].some((caractere) => caractere > ' ');

/**
 * Cada verificação devolve verdadeiro quando o valor é aceito. Valor ausente só é rejeitado
 * pelas regras de obrigatoriedade, como no provedor de validação.
 */
const VERIFICACOES = {
  NotNull: (valor) => !ausente(valor),
  NotEmpty: (valor) => !ausente(valor) && valor.length > 0,
  NotBlank: (valor) => !ausente(valor) && temConteudo(String(valor)),
  Size: (valor, { min, max }) => valor.length >= min && valor.length <= max,
  Pattern: (valor, { regexp }) => new RegExp(`^(?:${regexp.replaceAll('\\d', '[0-9]')})$`).test(valor),
  Min: (valor, { value }) => comoDecimal(valor).comparar(Decimal.de(BigInt(value))) >= 0,
  Max: (valor, { value }) => comoDecimal(valor).comparar(Decimal.de(BigInt(value))) <= 0,
  Positive: (valor) => comoDecimal(valor).sinal() > 0,
  PositiveOrZero: (valor) => comoDecimal(valor).sinal() >= 0,
  DecimalMax: (valor, { value }) => comoDecimal(valor).comparar(Decimal.de(value)) <= 0,
  DecimalMin: (valor, { value }) => comoDecimal(valor).comparar(Decimal.de(value)) >= 0,
  Digits(valor, { integer, fraction }) {
    const reduzido = comoDecimal(valor).removerZerosDireita();
    const inteiros = quantidadeDeDigitos(reduzido.valorNaoEscalado) - reduzido.escala;
    const fracionarios = Math.max(reduzido.escala, 0);
    return inteiros <= integer && fracionarios <= fraction;
  },
};

const OBRIGATORIEDADE = new Set(['NotNull', 'NotEmpty', 'NotBlank']);

function verificar(regra, valor) {
  if (ausente(valor) && !OBRIGATORIEDADE.has(regra.anotacao)) return true;
  return VERIFICACOES[regra.anotacao](valor, regra);
}

const caminhoDoCampo = (prefixo, campo) => (prefixo === '' ? campo : `${prefixo}.${campo}`);

function validarModelo(contexto, nomeDoModelo, objeto, prefixo) {
  const { modelos, mensagens, violacoes } = contexto;
  for (const { campo, regras, tipo, lista } of modelos[nomeDoModelo]) {
    const valor = objeto[campo];
    const caminho = caminhoDoCampo(prefixo, campo);
    for (const regra of regras) {
      if (!verificar(regra, valor)) {
        violacoes.push({ anotacao: regra.anotacao, campo: caminho, mensagem: mensagemDaRegra(regra, mensagens), valorRejeitado: valor });
      }
    }
    if (ausente(valor)) continue;
    if (tipo !== undefined) validarModelo(contexto, tipo, valor, caminho);
    if (lista !== undefined) {
      valor.forEach((elemento, indice) => {
        if (!ausente(elemento)) validarModelo(contexto, lista, elemento, `${caminho}[${indice}]`);
      });
    }
  }
  return violacoes;
}

/**
 * Valida um objeto contra um modelo. A ordem das violações é a de declaração dos campos e das
 * regras; o original não define ordem.
 *
 * @param {Record<string, CampoDoModelo[]>} modelos
 * @param {string} nomeDoModelo
 * @param {object} objeto
 * @param {{ mensagens?: Record<string, string> }} [opcoes] tabela de textos; o padrão é português do Brasil
 * @returns {Violacao[]}
 */
export function validarPorModelo(modelos, nomeDoModelo, objeto, { mensagens = MENSAGENS_PT_BR } = {}) {
  return validarModelo({ modelos, mensagens, violacoes: [] }, nomeDoModelo, objeto, '');
}

/** Texto do valor rejeitado como o original o escreve no detalhe. */
export function textoDoValorRejeitado(valor) {
  if (valor instanceof Decimal) return valor.paraTexto();
  if (Array.isArray(valor)) return `[${valor.map(textoDoValorRejeitado).join(', ')}]`;
  return String(valor);
}

/** Atalhos para declarar as regras dos modelos. */
export const REGRAS = Object.freeze({
  notNull: { anotacao: 'NotNull' },
  notEmpty: { anotacao: 'NotEmpty' },
  notBlank: { anotacao: 'NotBlank' },
  positive: { anotacao: 'Positive' },
  positiveOrZero: { anotacao: 'PositiveOrZero' },
  min: (value) => ({ anotacao: 'Min', value }),
  max: (value) => ({ anotacao: 'Max', value }),
  size: (minimo, maximo) => ({ anotacao: 'Size', min: minimo, max: maximo }),
  digits: (integer, fraction) => ({ anotacao: 'Digits', integer, fraction }),
  decimalMax: (value) => ({ anotacao: 'DecimalMax', value, inclusive: true }),
  decimalMin: (value) => ({ anotacao: 'DecimalMin', value, inclusive: true }),
  pattern: (regexp, mensagem) => ({ anotacao: 'Pattern', regexp, ...(mensagem === undefined ? {} : { mensagem }) }),
});
