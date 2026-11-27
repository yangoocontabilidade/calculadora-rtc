/** Siglas de documentos fiscais eletrônicos conhecidas, na ordem do enumerado do sistema oficial. */
const SIGLAS = Object.freeze({
  NFEABI: 'NFe ABI',
  NFE: 'NFe',
  NFCE: 'NFCe',
  CTE: 'CTe',
  CTEOS: 'CTe OS',
  CTESIMPLIFICADO: 'CT-e Simplificado',
  BPE: 'BPe',
  BPETA: 'BPe TA',
  BPETM: 'BPe TM',
  NF3E: 'NF3e',
  NFSE: 'NFSe',
  NFSEVIA: 'NFSe Via',
  NFCOM: 'NFCom',
  DERE: 'DERE',
  DIR: 'DIR',
  DUIMP: 'Duimp',
  NFAG: 'NFAg',
  NFGAS: 'NFGas',
});

const SEM_TRATAMENTO_NA_CALCULADORA = new Set(['NFEABI', 'DERE']);

/**
 * Normaliza a sigla: maiúsculas, sem espaço, hífen nem sublinhado. Os espaços são os da classe
 * `\s` do Java, só ASCII.
 * @param {string | null | undefined} sigla
 */
export function normalizarSigla(sigla) {
  return sigla == null ? '' : sigla.toUpperCase().replace(/[ \t\n\v\f\r\-_]/g, '');
}

/**
 * Resolve a sigla de um tipo de documento no conjunto conhecido.
 * @param {string} sigla
 * @returns {{ chave: string, sigla: string, semTratamento: boolean } | null} nulo se desconhecida
 */
export function resolverSiglaDfe(sigla) {
  const chave = normalizarSigla(sigla);
  if (!Object.hasOwn(SIGLAS, chave)) return null;
  return { chave, sigla: SIGLAS[chave], semTratamento: SEM_TRATAMENTO_NA_CALCULADORA.has(chave) };
}
