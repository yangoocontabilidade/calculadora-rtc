import {
  ESTADO_ITEM,
  INDICE_DE_OPERACAO,
  codigoDeValidacao,
  erroDeObservabilidade,
  erroDeValidacao,
} from '../erros/index.js';
import {
  calcularItem,
  compararNumeroDoObjeto,
  montarOperacaoDeConsumo,
  prepararOperacao,
  validadorDasOpcoes,
} from './calculadora.js';
import { textoDoValorRejeitado } from './estrutura/validacao.js';
import { totalizarOperacao } from './totais.js';

/** Erros que interrompem a operação no modo de observabilidade, antes ou no lugar dos itens. */
export class ErrosDoCalculo extends Error {
  /** @param {{ type: string, title: string, code: string, pointer: string, detail: string }[]} erros */
  constructor(erros) {
    super('Erros de cálculo encontrados');
    this.name = 'ErrosDoCalculo';
    this.erros = Object.freeze([...erros]);
  }
}

/**
 * Violação de validação de estrutura, como o validador de campos a relata.
 * @typedef {object} Violacao
 * @property {string} anotacao nome da regra violada (por exemplo `NotNull`)
 * @property {string} campo caminho da propriedade (por exemplo `itens[0].cst` ou `cst`)
 * @property {string} mensagem
 * @property {unknown} [valorRejeitado]
 */

/**
 * Validador de estrutura. Ausente, usa-se o equivalente às anotações do original; nulo desliga.
 * @typedef {object} ValidadorDeEstrutura
 * @property {(operacao: object) => Violacao[]} [validarOperacao]
 * @property {(item: object, indice: number) => Violacao[]} [validarItem]
 */

function detalharViolacao({ campo, mensagem, valorRejeitado }) {
  const ausente = valorRejeitado === null || valorRejeitado === undefined;
  return ausente ? `Campo '${campo}' ${mensagem}` : `Campo '${campo}' ${mensagem}, recebido: '${textoDoValorRejeitado(valorRejeitado)}'`;
}

const ehCampoDeItem = (campo) => campo.startsWith('itens[') || campo.startsWith('itens.');

function errosGlobaisDeEstrutura(entrada, validador, baseUrl) {
  const violacoes = validador?.validarOperacao?.(entrada) ?? [];
  return violacoes
    .filter((violacao) => !ehCampoDeItem(violacao.campo))
    .map((violacao) =>
      erroDeValidacao({
        codigo: codigoDeValidacao(violacao.anotacao),
        campo: violacao.campo,
        detalhe: detalharViolacao(violacao),
        baseUrl,
        global: true,
      }).erro,
    );
}

function prepararOuRelatar(entrada, dados, baseUrl) {
  try {
    return prepararOperacao(entrada, dados);
  } catch (erro) {
    throw new ErrosDoCalculo([erroDeObservabilidade(erro, { indice: INDICE_DE_OPERACAO, baseUrl }).erro]);
  }
}

function itemComViolacoes(item, indice, violacoes, baseUrl) {
  return {
    nObj: item.numero ?? indice + 1,
    estadoItem: ESTADO_ITEM.INCONSISTENCIA_ENTRADA,
    tribCalc: null,
    erros: violacoes.map(
      (violacao) =>
        erroDeValidacao({
          codigo: codigoDeValidacao(violacao.anotacao),
          campo: violacao.campo,
          detalhe: detalharViolacao(violacao),
          indice,
          baseUrl,
        }).erro,
    ),
  };
}

/** Um item no modo de observabilidade: violações de estrutura, cálculo ou o erro de domínio do item. */
function processarItem({ operacao, item, indice, data, tipoDfe }, opcoes) {
  const { validador, baseUrl } = opcoes;
  const violacoes = validador?.validarItem?.(item, indice) ?? [];
  if (violacoes.length > 0) return itemComViolacoes(item, indice, violacoes, baseUrl);
  const nObj = item.numero ?? indice + 1;
  try {
    const tribCalc = calcularItem({ operacao, item, data, tipoDfe }, opcoes);
    const simulado = item.aliquotasNominais !== null && item.aliquotasNominais !== undefined;
    return { nObj, estadoItem: simulado ? ESTADO_ITEM.CALCULO_SIMULADO : ESTADO_ITEM.CALCULADO, tribCalc, erros: null };
  } catch (erro) {
    const { estado, erro: detalhe } = erroDeObservabilidade(erro, { indice, baseUrl });
    return { nObj, estadoItem: estado, tribCalc: null, erros: [detalhe] };
  }
}

const foiCalculado = ({ estadoItem }) =>
  estadoItem === ESTADO_ITEM.CALCULADO || estadoItem === ESTADO_ITEM.CALCULO_SIMULADO;

/**
 * Calcula a operação no modo de observabilidade: cada item é calculado de forma independente e
 * relata no máximo um erro de domínio; os totais consideram só os itens calculados ou simulados.
 *
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {import('./calculadora.js').OpcoesDoCalculo & { baseUrl?: string, validador?: ValidadorDeEstrutura }} opcoes
 * @returns {{ oper: object | null, objetos: object[], total: object | null }}
 * @throws {ErrosDoCalculo} erros de estrutura globais ou erro de operação
 */
export function calcularTributosComObservabilidade(entrada, opcoes) {
  const configuracao = { ...opcoes, baseUrl: opcoes.baseUrl ?? '', validador: validadorDasOpcoes(opcoes) };
  const { dados, validador, baseUrl } = configuracao;
  const errosGlobais = errosGlobaisDeEstrutura(entrada, validador, baseUrl);
  if (errosGlobais.length > 0) throw new ErrosDoCalculo(errosGlobais);

  const { operacao, data, tipoDfe } = prepararOuRelatar(entrada, dados, baseUrl);
  const objetos = operacao.itens
    .map((item, indice) => processarItem({ operacao, item, indice, data, tipoDfe }, configuracao))
    .sort(compararNumeroDoObjeto);
  const calculados = objetos.filter(foiCalculado).map(({ nObj, tribCalc }) => ({ nObj, tribCalc }));
  return {
    oper: montarOperacaoDeConsumo(operacao, data, dados),
    objetos,
    total: calculados.length === 0 ? null : totalizarOperacao(calculados),
  };
}
