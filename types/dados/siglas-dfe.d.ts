/**
 * Normaliza a sigla: maiúsculas, sem espaço, hífen nem sublinhado. Os espaços são os da classe
 * `\s` do Java, só ASCII.
 * @param {string | null | undefined} sigla
 */
export function normalizarSigla(sigla: string | null | undefined): string;
/**
 * Resolve a sigla de um tipo de documento no conjunto conhecido.
 * @param {string} sigla
 * @returns {{ chave: string, sigla: string, semTratamento: boolean } | null} nulo se desconhecida
 */
export function resolverSiglaDfe(sigla: string): {
    chave: string;
    sigla: string;
    semTratamento: boolean;
} | null;
