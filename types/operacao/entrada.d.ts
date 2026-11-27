/**
 * Data e hora com deslocamento obrigatório, formato fixo e data existente no calendário. A fração
 * de segundo é aceita e não altera a data do fato gerador; a calculadora oficial a recusa, embora
 * o formato ISO 8601 a admita.
 *
 * @param {unknown} valor texto lido do JSON
 * @param {string} campo nome do campo, citado na mensagem de erro
 * @returns {string | null} o texto validado, ou nulo se ausente
 */
export function lerDataHora(valor: unknown, campo: string): string | null;
/**
 * @param {Record<string, any>} bruto
 * @returns {ItemDeEntrada}
 */
export function converterItem(bruto: Record<string, any>): ItemDeEntrada;
/**
 * Converte a operação recebida (objeto já lido do JSON) para o modelo de entrada do motor. Os
 * números podem chegar como `Decimal`, texto ou `number`; a leitura por {@link lerOperacaoJson}
 * preserva a escala do texto.
 *
 * @param {Record<string, any>} bruto
 * @returns {OperacaoDeEntrada}
 * @throws {ErroLeituraEntrada} enumerado de compra governamental desconhecido ou inteiro inválido
 */
export function converterOperacao(bruto: Record<string, any>): OperacaoDeEntrada;
/**
 * Lê o texto JSON da operação mantendo cada número como `Decimal` com a escala do texto.
 * @param {string} textoJson
 * @returns {OperacaoDeEntrada}
 */
export function lerOperacaoJson(textoJson: string): OperacaoDeEntrada;
/**
 * Data do fato gerador (yyyy-MM-dd): a data local de `dhFatoGerador` ou, na falta dele, de
 * `dataHoraEmissao`.
 * @param {OperacaoDeEntrada} operacao
 * @returns {string}
 * @throws {import('../erros/index.js').ErroDominio} DataFatoGeradorNaoInformadaException
 */
export function dataDoFatoGerador(operacao: OperacaoDeEntrada): string;
export { ErroLeituraEntrada };
export const CAMPOS_DOS_COMPONENTES: readonly string[];
export function anoDoFatoGerador(operacao: any): number;
export function tipoEnteDaOperacao(operacao: any): any;
/**
 * Operação de entrada já convertida: valores decimais são `Decimal`, códigos inteiros são
 * `number` e os enumerados de compra governamental são os seus códigos.
 */
export type OperacaoDeEntrada = {
    id: string | null;
    versao: string | null;
    /**
     * data e hora com deslocamento, em ISO 8601
     */
    dhFatoGerador: string | null;
    /**
     * campo antigo, usado quando `dhFatoGerador` falta
     */
    dataHoraEmissao: string | null;
    municipio: number | null;
    uf: string | null;
    tpDoc: number | null;
    gCompraGov: {
        tpEnteGov: number | null;
        tpOperGov: number | null;
    } | null;
    /**
     * nulo quando não informado, o que a validação de estrutura rejeita
     */
    itens: (ItemDeEntrada | null)[] | null;
};
export type ItemDeEntrada = {
    numero: number | null;
    ncm: string | null;
    nbs: string | null;
    cst: string | null;
    cClassTrib: string | null;
    baseCalculo: Decimal | null;
    quantidade: Decimal | null;
    unidade: string | null;
    impostoSeletivo: object | null;
    tributacaoRegular: {
        cst: string;
        cClassTrib: string;
    } | null;
    gComponentesBC: Record<string, Decimal | null> | null;
    aliquotasNominais: object | null;
    combustivel: CombustivelDeEntrada | null;
};
/**
 * Dados do combustível no regime específico (LC 214/2025, arts. 172 a 180). As alíquotas ad rem,
 * em reais por litro ou quilograma, prevalecem sobre as cadastradas.
 */
export type CombustivelDeEntrada = {
    /**
     * GASOLINA, EAC, DIESEL, BIODIESEL, GLP, EHC, QAV ou OLEO_COMBUSTIVEL
     */
    codigo: string | null;
    /**
     * biocombustível da mistura; o padrão é o do combustível
     */
    biocombustivel: string | null;
    /**
     * percentual do biocombustível na mistura
     */
    percentualBiocombustivel: Decimal | null;
    /**
     * diferença, em pontos percentuais, entre a mistura e o percentual obrigatório
     */
    variacaoPontoPercentual: Decimal | null;
    adRemCbs: Decimal | null;
    adRemCbsBiocombustivel: Decimal | null;
    adRemIbs: Decimal | null;
    adRemIbsBiocombustivel: Decimal | null;
};
import { ErroLeituraEntrada } from './erro-leitura.js';
import { Decimal } from '../numerico/index.js';
