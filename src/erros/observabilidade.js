import { CODIGOS_VALIDACAO, CODIGO_ERRO_INTERNO, ESTADO_ITEM } from './catalogo.js';
import { descreverErro } from './resposta.js';

const CODIGO_VALIDACAO_DESCONHECIDA = 'VAL-000';
const TITULO_VALIDACAO_PADRAO = 'Erro de validação';
const INDICE_DE_ARRAY = /\[(\d+)]/g;

/** Índice usado nos ponteiros dos erros que interrompem a operação antes dos itens. */
export const INDICE_DE_OPERACAO = -1;

/**
 * Identificador do tipo de erro. O original monta o endereço com o prefixo `/api` nos erros de item e
 * sem ele nos erros de validação de campos globais.
 * @param {string} codigo
 * @param {string} baseUrl
 * @param {{ global?: boolean }} [opcoes]
 */
export function uriDoTipo(codigo, baseUrl, { global = false } = {}) {
  const prefixo = global ? '' : '/api';
  return `${baseUrl}${prefixo}/calculadora/observabilidade/erros?codigo=${codigo}`;
}

/**
 * Ponteiro JSON do campo dentro da requisição. Sem campo, aponta para o próprio item. Campos
 * aninhados viram segmentos do ponteiro (`impostoSeletivo.cst` vira `impostoSeletivo/cst`); a
 * calculadora oficial mantém o ponto, e o ponteiro não chega ao campo.
 * @param {number} indice Posição do item, ou `INDICE_DE_OPERACAO` para erro de operação.
 * @param {string|null} [campo]
 */
export function ponteiroDoItem(indice, campo = null) {
  if (campo === null) return `#/itens/${indice}`;
  return `#/itens/${indice}/${campo.replace(INDICE_DE_ARRAY, '/$1').replaceAll('.', '/')}`;
}

/** Converte o caminho de uma propriedade global (`itens[0].cst`) em ponteiro JSON. */
export function ponteiroGlobal(campo) {
  return `#/${campo.replace(INDICE_DE_ARRAY, '/$1').replaceAll('.', '/')}`;
}

/**
 * Código VAL de uma anotação de validação; anotações desconhecidas recebem VAL-000.
 * @param {string} anotacao
 */
export function codigoDeValidacao(anotacao) {
  return CODIGOS_VALIDACAO.find((validacao) => validacao.anotacao === anotacao)?.codigo ?? CODIGO_VALIDACAO_DESCONHECIDA;
}

/**
 * Erro de domínio de um item no formato de observabilidade. Quem não tem código próprio é
 * relatado como CAL-999 e aponta para o item inteiro.
 * @param {unknown} erro
 * @param {{ indice: number, baseUrl: string }} contexto
 * @returns {{ estado: string, erro: { type: string, title: string, code: string, pointer: string, detail: string } }}
 */
export function erroDeObservabilidade(erro, { indice, baseUrl }) {
  const descricao = descreverErro(erro);
  const temCodigo = descricao.codigo !== null;
  const code = temCodigo ? descricao.codigo : CODIGO_ERRO_INTERNO;
  return {
    estado: temCodigo ? descricao.estado : ESTADO_ITEM.FALHA_TECNICA,
    erro: {
      type: uriDoTipo(code, baseUrl),
      title: descricao.titulo,
      code,
      pointer: ponteiroDoItem(indice, temCodigo ? descricao.campo : null),
      detail: erro?.message,
    },
  };
}

/**
 * Violação de validação de campo de um item (ou, com `global`, de um campo da operação).
 * @param {{ codigo: string, campo: string, detalhe: string, indice?: number, baseUrl: string, global?: boolean }} violacao
 */
export function erroDeValidacao({ codigo, campo, detalhe, indice, baseUrl, global = false }) {
  const titulo = CODIGOS_VALIDACAO.find((validacao) => validacao.codigo === codigo)?.titulo ?? TITULO_VALIDACAO_PADRAO;
  return {
    estado: ESTADO_ITEM.INCONSISTENCIA_ENTRADA,
    erro: {
      type: uriDoTipo(codigo, baseUrl, { global }),
      title: titulo,
      code: codigo,
      pointer: global ? ponteiroGlobal(campo) : ponteiroDoItem(indice, campo),
      detail: detalhe,
    },
  };
}

/**
 * Resposta 422 que reúne os erros de operação no modo de observabilidade.
 * @param {{ type: string, title: string, code: string, pointer: string, detail: string }[]} erros
 * @param {{ instante: Date|string }} opcoes
 */
export function respostaDeErrosDoCalculo(erros, { instante }) {
  return {
    type: 'about:blank',
    title: 'Erros no processamento do cálculo',
    status: 422,
    detail: `O cálculo contém ${erros.length} erro(s).`,
    timestamp: instante instanceof Date ? instante.toISOString() : instante,
    errors: erros,
  };
}
