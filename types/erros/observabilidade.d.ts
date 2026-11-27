/**
 * Identificador do tipo de erro. O original monta o endereço com o prefixo `/api` nos erros de item e
 * sem ele nos erros de validação de campos globais.
 * @param {string} codigo
 * @param {string} baseUrl
 * @param {{ global?: boolean }} [opcoes]
 */
export function uriDoTipo(codigo: string, baseUrl: string, { global }?: {
    global?: boolean;
}): string;
/**
 * Ponteiro JSON do campo dentro da requisição. Sem campo, aponta para o próprio item. Campos
 * aninhados viram segmentos do ponteiro (`impostoSeletivo.cst` vira `impostoSeletivo/cst`); a
 * calculadora oficial mantém o ponto, e o ponteiro não chega ao campo.
 * @param {number} indice Posição do item, ou `INDICE_DE_OPERACAO` para erro de operação.
 * @param {string|null} [campo]
 */
export function ponteiroDoItem(indice: number, campo?: string | null): string;
/** Converte o caminho de uma propriedade global (`itens[0].cst`) em ponteiro JSON. */
export function ponteiroGlobal(campo: any): string;
/**
 * Código VAL de uma anotação de validação; anotações desconhecidas recebem VAL-000.
 * @param {string} anotacao
 */
export function codigoDeValidacao(anotacao: string): string;
/**
 * Erro de domínio de um item no formato de observabilidade. Quem não tem código próprio é
 * relatado como CAL-999 e aponta para o item inteiro.
 * @param {unknown} erro
 * @param {{ indice: number, baseUrl: string }} contexto
 * @returns {{ estado: string, erro: { type: string, title: string, code: string, pointer: string, detail: string } }}
 */
export function erroDeObservabilidade(erro: unknown, { indice, baseUrl }: {
    indice: number;
    baseUrl: string;
}): {
    estado: string;
    erro: {
        type: string;
        title: string;
        code: string;
        pointer: string;
        detail: string;
    };
};
/**
 * Violação de validação de campo de um item (ou, com `global`, de um campo da operação).
 * @param {{ codigo: string, campo: string, detalhe: string, indice?: number, baseUrl: string, global?: boolean }} violacao
 */
export function erroDeValidacao({ codigo, campo, detalhe, indice, baseUrl, global }: {
    codigo: string;
    campo: string;
    detalhe: string;
    indice?: number;
    baseUrl: string;
    global?: boolean;
}): {
    estado: "INCONSISTENCIA_ENTRADA";
    erro: {
        type: string;
        title: string;
        code: string;
        pointer: string;
        detail: string;
    };
};
/**
 * Resposta 422 que reúne os erros de operação no modo de observabilidade.
 * @param {{ type: string, title: string, code: string, pointer: string, detail: string }[]} erros
 * @param {{ instante: Date|string }} opcoes
 */
export function respostaDeErrosDoCalculo(erros: {
    type: string;
    title: string;
    code: string;
    pointer: string;
    detail: string;
}[], { instante }: {
    instante: Date | string;
}): {
    type: string;
    title: string;
    status: number;
    detail: string;
    timestamp: string;
    errors: {
        type: string;
        title: string;
        code: string;
        pointer: string;
        detail: string;
    }[];
};
/** Índice usado nos ponteiros dos erros que interrompem a operação antes dos itens. */
export const INDICE_DE_OPERACAO: -1;
