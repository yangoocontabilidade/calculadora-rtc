/**
 * Converte o resultado do cálculo na árvore JSON do original: decimais como texto, com a
 * formatação de cada campo, campos nulos omitidos e a ordem de campos de cada grupo.
 *
 * @param {object} resultado retorno de `calcularTributos`
 * @returns {object} objeto pronto para `JSON.stringify`
 * @throws {ErroSerializacao} valor negativo, código ou unidade fora do formato
 */
export function serializarResultado(resultado: object): object;
/**
 * Mesmo que {@link serializarResultado}, para o retorno de `calcularTributosComObservabilidade`.
 * @param {object} resultado
 */
export function serializarResultadoComObservabilidade(resultado: object): {};
/** Texto JSON do resultado no modo normal. */
export function resultadoParaJson(resultado: any): string;
/** Texto JSON do resultado no modo de observabilidade. */
export function resultadoComObservabilidadeParaJson(resultado: any): string;
