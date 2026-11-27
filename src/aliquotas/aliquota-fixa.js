import { Decimal } from '../numerico/index.js';
import { COMPONENTES } from './resolvedor.js';

/** Escala da parcela de cada tributo, em pontos percentuais. */
const ESCALA_DA_PARCELA = 8;

/**
 * Regimes de alíquota fixa sobre a receita (LC 214/2025, arts. 485 e 486). O montante total é
 * distribuído entre CBS, IBS estadual e IBS municipal na proporção das alíquotas de referência.
 *
 * @param {object} tabela conteúdo de `regimes-aliquota-fixa.json`
 */
export function criarResolvedorDeAliquotaFixa(tabela) {
  if (tabela?.classificacoes === null || typeof tabela?.classificacoes !== 'object') {
    throw new Error('regimes-aliquota-fixa.json: classificacoes ausentes');
  }
  const regimes = new Map(Object.entries(tabela.classificacoes).map(([codigo, regime]) => [codigo, { ...regime, total: Decimal.de(regime.total) }]));

  /**
   * Parcela do tributo no montante fixo da classificação.
   *
   * @param {string} codigoClassificacao
   * @param {'cbs' | 'ibsEstadual' | 'ibsMunicipal'} componente
   * @param {Record<string, import('./resolvedor.js').AliquotaResolvida> | null} referencias
   * @returns {import('./resolvedor.js').AliquotaResolvida | null} nulo se a classificação não é de alíquota fixa
   */
  function resolver(codigoClassificacao, componente, referencias) {
    const regime = regimes.get(codigoClassificacao);
    if (!regime || referencias === null) return null;
    const soma = Decimal.somar(COMPONENTES.map((nome) => referencias[nome].valor));
    if (soma.ehZero()) return null;
    const valor = regime.total.multiplicar(referencias[componente].valor).dividirComEscala(soma, ESCALA_DA_PARCELA);
    const projetada = COMPONENTES.some((nome) => referencias[nome].situacao === 'PROJECAO');
    return {
      valor,
      situacao: projetada ? 'PROJECAO' : 'OFICIAL',
      fundamentacao: `${regime.fundamentacao}; ${regime.total.paraTextoPlano()}% distribuídos pela proporção das alíquotas de referência`,
      fonte: tabela.fonte ?? null,
    };
  }

  return Object.freeze({ resolver, ehAliquotaFixa: (codigo) => regimes.has(codigo) });
}
