/**
 * Resolve o que o catálogo sabe sobre um erro. Só erros de domínio cuja exceção consta do catálogo
 * têm entrada; qualquer outro vira erro de sistema não previsto, com situação 500.
 * @param {unknown} erro
 */
export function descreverErro(erro: unknown): {
    status: number;
    estado: "FALHA_TECNICA";
    campo: any;
    alcancavel: boolean;
    tipoProblema: "ERRO_SISTEMA";
    titulo: "Erro de sistema não previsto";
    caminho: "erro-de-sistema-nao-previsto";
    excecao: any;
    codigo: any;
} | {
    excecao: string;
    codigo: string;
    tipoProblema: string;
    titulo: string;
    caminho: string;
    status: number;
    estado: string;
    campo: string;
    alcancavel: boolean;
};
/**
 * Título e descrição de um código REG, CAL ou VAL, como o serviço de consulta de erros do original.
 * @param {string|null|undefined} codigo
 * @returns {{ codigo: string, titulo: string, descricao: string }|undefined}
 */
export function buscarPorCodigo(codigo: string | null | undefined): {
    codigo: string;
    titulo: string;
    descricao: string;
} | undefined;
/**
 * Corpo da resposta de erro do modo normal para um erro de domínio ou de sistema.
 * @param {unknown} erro
 * @param {{ baseUrl: string, instante: Date|string }} opcoes `baseUrl` no formato `esquema://host`.
 */
export function paraRespostaDeErro(erro: unknown, opcoes: {
    baseUrl: string;
    instante: Date | string;
}): {
    type: string;
    title: any;
    status: any;
    detail: any;
    timestamp: any;
} | {
    type: string;
    title: string;
    status: number;
    detail: string;
};
/**
 * Resposta para violações de validação de campos da requisição.
 * @param {{ campo: string, mensagem: string }[]} violacoes
 * @param {{ baseUrl: string, instante: Date|string }} opcoes
 */
export function respostaDeCamposInvalidos(violacoes: {
    campo: string;
    mensagem: string;
}[], opcoes: {
    baseUrl: string;
    instante: Date | string;
}): {
    type: string;
    title: any;
    status: any;
    detail: any;
    timestamp: any;
};
/**
 * Resposta para parâmetro de requisição de tipo incompatível.
 * @param {{ propriedade: string, valor: unknown }} parametro
 * @param {{ baseUrl: string, instante: Date|string }} opcoes
 */
export function respostaDeParametroInvalido({ propriedade, valor }: {
    propriedade: string;
    valor: unknown;
}, opcoes: {
    baseUrl: string;
    instante: Date | string;
}): {
    type: string;
    title: any;
    status: any;
    detail: any;
    timestamp: any;
};
/**
 * Resposta para corpo de requisição ilegível; o detalhe é a mensagem do leitor.
 * @param {string} mensagem
 * @param {{ baseUrl: string, instante: Date|string }} opcoes
 */
export function respostaDeCorpoIlegivel(mensagem: string, opcoes: {
    baseUrl: string;
    instante: Date | string;
}): {
    type: string;
    title: any;
    status: any;
    detail: any;
    timestamp: any;
};
/**
 * Resposta padrão do framework do original para parâmetro obrigatório ausente, que não passa
 * pelo tratador próprio e por isso não tem tipo nem instante.
 * @param {ErroParametroAusente} erro
 */
export function respostaDeParametroAusente(erro: ErroParametroAusente): {
    type: string;
    title: string;
    status: number;
    detail: string;
};
import { ErroParametroAusente } from './erros-de-requisicao.js';
