import { Decimal, ErroSerializacao, serializarAliquota, serializarMoeda, serializarQuantidade } from '../numerico/index.js';
import { GRUPOS } from './esquema-roc.js';

const ausente = (valor) => valor === null || valor === undefined;

function textoComPadrao(padrao, mensagem) {
  return (valor) => {
    if (!padrao.test(valor)) throw new ErroSerializacao(mensagem, 'IOException');
    return valor;
  };
}

function unidade(valor) {
  if (valor.length === 0 || valor.length > 6) {
    throw new ErroSerializacao('uTrib deve ter entre 1 e 6 caracteres', 'IOException');
  }
  return valor;
}

function exigirDecimal(serializar) {
  return (valor, caminho) => {
    if (!(valor instanceof Decimal)) throw new TypeError(`${caminho}: esperado Decimal`);
    return serializar(valor);
  };
}

function exigirTipo(tipo) {
  return (valor, caminho) => {
    if (typeof valor !== tipo) throw new TypeError(`${caminho}: esperado ${tipo}`);
    return valor;
  };
}

const ESCRITORES = {
  moeda: exigirDecimal(serializarMoeda),
  aliquota: exigirDecimal(serializarAliquota),
  quantidade: exigirDecimal(serializarQuantidade),
  cst: textoComPadrao(/^[0-9]{3}$/, 'TCST deve ser uma string de exatamente 3 dígitos numéricos'),
  classificacao: textoComPadrao(/^[0-9]{6}$/, 'TcClassTrib deve ser uma string de exatamente 6 dígitos numéricos'),
  unidade,
  texto: exigirTipo('string'),
  booleano: exigirTipo('boolean'),
  inteiro(valor, caminho) {
    if (!Number.isInteger(valor)) throw new TypeError(`${caminho}: esperado inteiro`);
    return valor;
  },
};

function escreverGrupo(nomeDoGrupo, objeto, caminho) {
  const campos = GRUPOS[nomeDoGrupo];
  const conhecidos = new Set(campos.map(([nome]) => nome));
  const desconhecido = Object.keys(objeto).find((chave) => !conhecidos.has(chave) && !ausente(objeto[chave]));
  if (desconhecido !== undefined) throw new TypeError(`${caminho}.${desconhecido}: campo fora do grupo ${nomeDoGrupo}`);

  const saida = {};
  for (const [nome, forma] of campos) {
    const valor = objeto[nome];
    const caminhoDoCampo = `${caminho}.${nome}`;
    if (ausente(valor)) {
      if (forma === 'booleano') saida[nome] = false;
      continue;
    }
    saida[nome] = escreverValor(forma, valor, caminhoDoCampo);
  }
  return saida;
}

function escreverValor(forma, valor, caminho) {
  if (typeof forma === 'string') return ESCRITORES[forma](valor, caminho);
  if (forma.grupo) return escreverGrupo(forma.grupo, valor, caminho);
  if (!Array.isArray(valor)) throw new TypeError(`${caminho}: esperada lista`);
  return valor.map((elemento, indice) => {
    const caminhoDoElemento = `${caminho}[${indice}]`;
    if (ausente(elemento)) return null;
    return escreverGrupo(forma.lista, elemento, caminhoDoElemento);
  });
}

/**
 * Converte o resultado do cálculo na árvore JSON do original: decimais como texto, com a
 * formatação de cada campo, campos nulos omitidos e a ordem de campos de cada grupo.
 *
 * @param {object} resultado retorno de `calcularTributos`
 * @returns {object} objeto pronto para `JSON.stringify`
 * @throws {ErroSerializacao} valor negativo, código ou unidade fora do formato
 */
export function serializarResultado(resultado) {
  return escreverGrupo('ROC', resultado, '$');
}

/**
 * Mesmo que {@link serializarResultado}, para o retorno de `calcularTributosComObservabilidade`.
 * @param {object} resultado
 */
export function serializarResultadoComObservabilidade(resultado) {
  return escreverGrupo('ObservabilidadeROC', resultado, '$');
}

/** Texto JSON do resultado no modo normal. */
export function resultadoParaJson(resultado) {
  return JSON.stringify(serializarResultado(resultado));
}

/** Texto JSON do resultado no modo de observabilidade. */
export function resultadoComObservabilidadeParaJson(resultado) {
  return JSON.stringify(serializarResultadoComObservabilidade(resultado));
}
