/**
 * Lê as tabelas exigidas pelas consultas, confere a estrutura e monta os índices. Uma tabela
 * ausente ou com colunas diferentes das esperadas interrompe o carregamento.
 *
 * Se a fonte oferece os bytes dos arquivos, o hash SHA-256 e a contagem de linhas de cada
 * tabela são conferidos contra o manifesto, a menos que `verificarManifesto` seja falso.
 *
 * @param {import('./fonte.js').FonteDeDados} fonte
 * @param {{ verificarManifesto?: boolean }} [opcoes]
 * @returns {Promise<Dados>}
 */
export function carregarDados(fonte: import("./fonte.js").FonteDeDados, { verificarManifesto }?: {
    verificarManifesto?: boolean;
}): Promise<Dados>;
/**
 * Carga síncrona, sem conferência do manifesto, para a leitura automática dos dados que
 * acompanham o pacote. As regras de estrutura e de arquivos opcionais são as de `carregarDados`.
 *
 * @param {(nomeDoArquivo: string) => unknown} ler devolve o JSON do arquivo; falha se ele não existir
 * @returns {Dados}
 */
export function carregarDadosSincrono(ler: (nomeDoArquivo: string) => unknown): Dados;
export type Dados = {
    /**
     * versão declarada no manifesto, se houver
     */
    versaoConjuntoDados: string | null;
    /**
     * verdadeiro se hash e contagens foram conferidos
     */
    manifestoVerificado: boolean;
    /**
     * linhas de cada tabela, com decimais já convertidos
     */
    tabelas: import("./indices.js").Tabelas;
    /**
     * estruturas de consulta
     */
    indices: ReturnType<typeof construirIndices>;
    /**
     * alíquotas gerais e próprias dos entes
     */
    aliquotas: ReturnType<typeof criarResolvedorDeAliquotas> | null;
    /**
     * regras automáticas do Imposto Seletivo
     */
    impostoSeletivo: ReturnType<typeof criarResolvedorDoImpostoSeletivo> | null;
    /**
     * regimes de alíquota fixa
     */
    aliquotaFixa: ReturnType<typeof criarResolvedorDeAliquotaFixa> | null;
    /**
     * regime dos combustíveis
     */
    monofasia: ReturnType<typeof criarResolvedorDaMonofasia> | null;
};
import { construirIndices } from './indices.js';
import { criarResolvedorDeAliquotas } from '../aliquotas/resolvedor.js';
import { criarResolvedorDoImpostoSeletivo } from '../aliquotas/imposto-seletivo.js';
import { criarResolvedorDeAliquotaFixa } from '../aliquotas/aliquota-fixa.js';
import { criarResolvedorDaMonofasia } from '../aliquotas/monofasia.js';
