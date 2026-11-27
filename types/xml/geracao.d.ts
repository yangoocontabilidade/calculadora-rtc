/**
 * Gera o grupo de tributação do documento em XML a partir do ROC.
 *
 * @param {object} roc ROC como trafega em JSON (resposta do cálculo já lida); para o resultado interno
 *   do motor, use {@link gerarXmlDoResultado}
 * @param {string} tipo mnemônico do documento
 * @param {{ recuo?: string }} [opcoes] texto de cada nível de recuo; o padrão é o dos exemplos do original
 * @returns {string}
 * @throws {ErroLeituraEntrada} ROC com valor ilegível
 * @throws {import('../erros/index.js').ErroDominio} quantidade de objetos ou total incompatível com o documento (CampoInvalidoException)
 */
export function gerarXml(roc: object, tipo: string, { recuo }?: {
    recuo?: string;
}): string;
/**
 * Gera o XML a partir do resultado de `calcularTributos`, passando antes pelo JSON da resposta,
 * como no original, em que o XML é gerado do ROC devolvido pelo cálculo e não dos valores
 * internos (que têm escala 8).
 *
 * @param {object} resultado
 * @param {string} tipo mnemônico do documento
 * @param {{ recuo?: string }} [opcoes]
 */
export function gerarXmlDoResultado(resultado: object, tipo: string, opcoes?: {
    recuo?: string;
}): string;
export function listarDocumentosDeGeracao(): {
    nome: string;
    mnemonico: string;
    versaoNotaTecnica: string;
}[];
export function listarDocumentosDeValidacao(): {
    nome: string;
    mnemonico: string;
    versaoNotaTecnica: string;
}[];
