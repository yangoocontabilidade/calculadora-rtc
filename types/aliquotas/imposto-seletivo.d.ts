/**
 * Resolve a alíquota ad valorem do Imposto Seletivo pelo NCM, a partir da tabela de regras
 * automáticas. Vale o prefixo mais longo entre regras e exceções: um NCM cuja alíquota depende de
 * dado que o código não traz (teor alcoólico, destaque Ex, critérios de veículos) não recebe
 * alíquota automática, mesmo que um prefixo mais curto tenha regra.
 *
 * @param {object} tabela conteúdo de `imposto-seletivo-automatico.json`
 */
export function criarResolvedorDoImpostoSeletivo(tabela: object): Readonly<{
    resolver: ({ ncm, data }: {
        ncm: string | null;
        data: string;
    }) => {
        aliquotaAdValorem: Decimal;
        situacao: string;
        fundamentacao: string;
        fonte: string | null;
    } | null;
}>;
import { Decimal } from '../numerico/index.js';
