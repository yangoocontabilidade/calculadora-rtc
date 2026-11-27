/**
 * Decompõe o modelo em trechos literais e marcadores `[chave]`. Um `[` sem `]` posterior encerra a
 * decomposição e o restante do modelo vira literal, colchete incluído.
 *
 * @param {string} modelo
 * @returns {Trecho[]}
 */
export function decomporModelo(modelo: string): Trecho[];
/**
 * Substitui cada marcador `[chave]` pelo valor correspondente. Marcador sem valor vira texto vazio.
 * Modelo sem `[` é devolvido como veio.
 *
 * @param {string} modelo
 * @param {Readonly<Record<string, string>>} valores
 * @returns {string}
 */
export function substituirMarcadores(modelo: string, valores: Readonly<Record<string, string>>): string;
export type Trecho = {
    /**
     * trecho literal, ou nulo quando o trecho é um marcador
     */
    texto: string | null;
    /**
     * nome do marcador, ou nulo quando o trecho é literal
     */
    chave: string | null;
};
