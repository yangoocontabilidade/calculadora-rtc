import { dataDoFatoGerador } from './entrada.js';

/** Valores do aviso de dados simulados, como no cabeçalho de resposta do original. */
export const AVISOS_DE_DADOS_SIMULADOS = Object.freeze({
  CASO_GERAL: 1,
  CASO_COMPRAS_GOVERNAMENTAIS: 2,
  CASO_IMPOSTO_SELETIVO: 3,
  CASO_COMPRAS_GOVERNAMENTAIS_IS: 4,
  CASO_ALIQUOTAS_FICTICIAS: 5,
  CASO_CALCULOS_SIMULADOS: 6,
});

const CSTS_COM_ALIQUOTAS_FICTICIAS = new Set(['010', '220', '221']);

/**
 * Aviso de dados simulados da operação, ou nulo. O original não detecta compras governamentais,
 * então os casos que dependem dela nunca ocorrem.
 *
 * @param {import('./entrada.js').OperacaoDeEntrada} operacao
 * @returns {number | null}
 */
export function avisoDeDadosSimulados(operacao) {
  const data = dataDoFatoGerador(operacao);
  if (data > '2026-12-31') return AVISOS_DE_DADOS_SIMULADOS.CASO_CALCULOS_SIMULADOS;

  const temComprasGovernamentais = false;
  const temImpostoSeletivo = operacao.itens.some((item) => item.impostoSeletivo !== null && item.impostoSeletivo !== undefined);
  const temAliquotasFicticias = operacao.itens.some((item) => CSTS_COM_ALIQUOTAS_FICTICIAS.has(item.cst));

  if (temAliquotasFicticias && data > '2025-12-31') return AVISOS_DE_DADOS_SIMULADOS.CASO_ALIQUOTAS_FICTICIAS;
  if (data < '2027-01-01') return null;
  if (temComprasGovernamentais && temImpostoSeletivo) return AVISOS_DE_DADOS_SIMULADOS.CASO_COMPRAS_GOVERNAMENTAIS_IS;
  if (temImpostoSeletivo) return AVISOS_DE_DADOS_SIMULADOS.CASO_IMPOSTO_SELETIVO;
  if (temComprasGovernamentais) return AVISOS_DE_DADOS_SIMULADOS.CASO_COMPRAS_GOVERNAMENTAIS;
  return AVISOS_DE_DADOS_SIMULADOS.CASO_GERAL;
}
