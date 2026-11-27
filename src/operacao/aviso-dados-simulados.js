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

const presente = (valor) => valor !== null && valor !== undefined;

/** O item traz ao menos uma alíquota informada pelo usuário, nominal ou ad rem de combustível. */
function informouAliquotas(item) {
  const nominais = item.aliquotasNominais;
  const is = nominais?.impostoSeletivo;
  const combustivel = item.combustivel;
  return [
    nominais?.cbs,
    nominais?.ibsEstadual,
    nominais?.ibsMunicipal,
    is?.adValorem,
    is?.adRem,
    combustivel?.adRemCbs,
    combustivel?.adRemCbsBiocombustivel,
    combustivel?.adRemIbs,
    combustivel?.adRemIbsBiocombustivel,
  ].some(presente);
}

/**
 * Aviso de dados simulados da operação, ou nulo, conforme os casos documentados para o cabeçalho
 * `x-warning-dados-simulados`. A partir de 2027 o caso depende do conteúdo: alíquotas informadas
 * pelo usuário (6), compra governamental com Imposto Seletivo (4), Imposto Seletivo (3), compra
 * governamental (2) ou caso geral (1). A calculadora oficial devolve 6 para qualquer operação a
 * partir de 2027 e não detecta compra governamental.
 *
 * @param {import('./entrada.js').OperacaoDeEntrada} operacao
 * @returns {number | null}
 */
export function avisoDeDadosSimulados(operacao) {
  const data = dataDoFatoGerador(operacao);
  const temAliquotasFicticias = operacao.itens.some((item) => CSTS_COM_ALIQUOTAS_FICTICIAS.has(item.cst));
  if (temAliquotasFicticias && data > '2025-12-31' && data < '2027-01-01') return AVISOS_DE_DADOS_SIMULADOS.CASO_ALIQUOTAS_FICTICIAS;
  if (data < '2027-01-01') return null;

  const temComprasGovernamentais = presente(operacao.gCompraGov);
  const temImpostoSeletivo = operacao.itens.some((item) => presente(item.impostoSeletivo));
  if (operacao.itens.some(informouAliquotas)) return AVISOS_DE_DADOS_SIMULADOS.CASO_CALCULOS_SIMULADOS;
  if (temComprasGovernamentais && temImpostoSeletivo) return AVISOS_DE_DADOS_SIMULADOS.CASO_COMPRAS_GOVERNAMENTAIS_IS;
  if (temImpostoSeletivo) return AVISOS_DE_DADOS_SIMULADOS.CASO_IMPOSTO_SELETIVO;
  if (temComprasGovernamentais) return AVISOS_DE_DADOS_SIMULADOS.CASO_COMPRAS_GOVERNAMENTAIS;
  return AVISOS_DE_DADOS_SIMULADOS.CASO_GERAL;
}
