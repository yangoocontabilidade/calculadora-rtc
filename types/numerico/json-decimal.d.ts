/** Lê JSON com o analisador próprio, sem depender do texto de origem do `JSON.parse`. */
export function analisarJsonDecimal(texto: any): any;
/**
 * @param {string} texto documento JSON
 * @returns {any} valor lido, com números como `Decimal`
 * @throws {SyntaxError} documento malformado
 */
export function lerJsonDecimal(texto: string): any;
/**
 * Leitura de JSON em que cada número vira `Decimal` com a escala escrita no texto (`2.50` mantém
 * duas casas). O `JSON.parse` nativo só expõe o texto do número nos ambientes que implementam o
 * acesso ao texto de origem; nos demais é usado o analisador próprio deste módulo, que segue a
 * mesma gramática.
 */
export class ErroJson extends SyntaxError {
    constructor(mensagem: any);
}
