/** Moeda: duas casas, empate para o par. */
export function formatarMoeda(valor: any): any;
/** Alíquota: até quatro casas, sem zeros à direita e com no mínimo duas. */
export function formatarAliquota(valor: any): any;
/** Quantidade: inteiro quando não há parte fracionária, senão quatro casas. */
export function formatarQuantidade(valor: any): any;
/**
 * Falha ao escrever um campo da resposta. `excecao` guarda o tipo lançado pelo original:
 * `IllegalArgumentException` nos números e `IOException` nos códigos e unidades.
 */
export class ErroSerializacao extends Error {
    constructor(mensagem: any, excecao?: string);
    excecao: string;
}
export function serializarMoeda(valor: any): any;
export function serializarAliquota(valor: any): any;
export function serializarQuantidade(valor: any): any;
