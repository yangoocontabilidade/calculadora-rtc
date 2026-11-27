import { Decimal } from '../numerico/index.js';

/**
 * Resolve a alíquota ad valorem do Imposto Seletivo pelo NCM, a partir da tabela de regras
 * automáticas. Vale o prefixo mais longo entre regras e exceções: um NCM cuja alíquota depende de
 * dado que o código não traz (teor alcoólico, destaque Ex, critérios de veículos) não recebe
 * alíquota automática, mesmo que um prefixo mais curto tenha regra.
 *
 * @param {object} tabela conteúdo de `imposto-seletivo-automatico.json`
 */
export function criarResolvedorDoImpostoSeletivo(tabela) {
  if (!Array.isArray(tabela?.regras) || !Array.isArray(tabela?.exigem_informacao)) {
    throw new Error('imposto-seletivo-automatico.json: regras ou exigem_informacao ausentes');
  }
  const candidatos = [
    ...tabela.regras.map((regra) => ({ ...regra, adValorem: Decimal.de(regra.adValorem) })),
    ...tabela.exigem_informacao.map((excecao) => ({ ...excecao, adValorem: null })),
  ].sort((a, b) => b.prefixo.length - a.prefixo.length);

  /**
   * @param {{ ncm: string | null, data: string }} item
   * @returns {{ aliquotaAdValorem: Decimal, situacao: string, fundamentacao: string, fonte: string | null } | null}
   */
  function resolver({ ncm, data }) {
    if (typeof ncm !== 'string' || data < tabela.inicio) return null;
    const candidato = candidatos.find((regra) => ncm.startsWith(regra.prefixo));
    if (!candidato || candidato.adValorem === null) return null;
    return {
      aliquotaAdValorem: candidato.adValorem,
      situacao: tabela.situacao,
      fundamentacao: candidato.fundamentacao,
      fonte: tabela.fonte ?? null,
    };
  }

  return Object.freeze({ resolver });
}
