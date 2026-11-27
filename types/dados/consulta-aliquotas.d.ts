/**
 * Consultas de alíquotas, percentuais de redução, redutor de compra governamental e percentual
 * de transferência de CBS. Valores decimais saem como `Decimal`, na escala em que foram gravados.
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarConsultasDeAliquotas({ indices }: import("./carregador.js").Dados): {
    /**
     * Alíquota de referência do tributo na data.
     * @param {number} idTributo 1 IS, 2 CBS, 3 IBS estadual, 4 IBS municipal
     * @param {string} data yyyy-MM-dd
     * @returns {Decimal} valor em percentagem, como gravado
     * @throws {ErroDominio} AliquotaReferenciaNaoEncontradaException se não há linha vigente
     */
    buscarAliquotaReferencia(idTributo: number, data: string): Decimal;
    /**
     * Alíquota de referência combinada com a alíquota padrão da UF e do município. A igualdade de
     * UF e município é exata: parâmetro nulo só casa com linha de padrão de UF ou município nulo.
     * @param {number} idTributo
     * @param {number | null} codigoUf
     * @param {number | null} municipio
     * @param {string} data
     * @returns {{ valorReferencia: Decimal, valorPadrao: Decimal | null, formaAplicacao: string | null, valorAplicavel: Decimal }}
     * @throws {ErroDominio} AliquotaNaoEncontradaException se não há referência vigente
     */
    buscarAliquotaPadrao(idTributo: number, codigoUf: number | null, municipio: number | null, data: string): {
        valorReferencia: Decimal;
        valorPadrao: Decimal | null;
        formaAplicacao: string | null;
        valorAplicavel: Decimal;
    };
    /**
     * Alíquota ad valorem ligada a uma classificação tributária, para os tipos de alíquota
     * uniforme setorial e fixa.
     * @returns {Decimal | null} nulo se não há linha ou se a linha não tem valor
     * @throws {ErroDominio} ErroGenericoValidacaoException se há mais de uma linha vigente
     */
    buscarAliquotaAdValoremPorClassificacao(idTributo: any, idClassificacao: any, data: any): Decimal | null;
    /**
     * Alíquota ad valorem de serviço pela NBS. Exige que a NBS exista e que reste exatamente uma
     * linha depois das exclusões por exceção.
     * @param {string | null} nbs
     * @param {number} idTributo
     * @param {number | null} idClassificacao sem filtro de classificação se nulo
     * @param {string} data
     * @returns {{ valor: Decimal | null } | null} nulo se nenhuma linha se aplica
     * @throws {ErroDominio} ErroGenericoValidacaoException se restar mais de uma linha
     */
    buscarAliquotaAdValoremServico: (nbs: any, idTributo: any, idClassificacao: any, data: any) => {
        valor: any;
    };
    /**
     * Mesma seleção de {@link buscarAliquotaAdValoremServico}, devolvendo somente o valor.
     * @returns {Decimal | null}
     */
    buscarValorAdValoremServico(nbs: any, idTributo: any, idClassificacao: any, data: any): Decimal | null;
    /**
     * Alíquota ad valorem de produto pelo NCM, escolhendo o prefixo mais longo que não foi
     * excluído por exceção. Empate de comprimento fica com a primeira linha da tabela.
     * @returns {{ valor: Decimal | null } | null} nulo se nenhuma linha se aplica
     */
    buscarAliquotaAdValoremProduto(ncm: any, idTributo: any, data: any): {
        valor: Decimal | null;
    } | null;
    /**
     * Alíquota ad rem de produto pelo NCM, com a sigla da unidade de medida.
     * @returns {{ valor: Decimal | null, unidadeMedida: string } | null}
     */
    buscarAliquotaAdRemProduto(ncm: any, idTributo: any, data: any): {
        valor: Decimal | null;
        unidadeMedida: string;
    } | null;
    /** Há ao menos uma alíquota ad valorem de produto aplicável ao NCM, qualquer que seja o valor. */
    existeNcmAdValorem(ncm: any, idTributo: any, data: any): boolean;
    /** Há ao menos uma alíquota ad valorem de serviço aplicável à NBS, qualquer que seja o valor. */
    existeNbsAdValorem(nbs: any, idTributo: any, data: any): boolean;
    /**
     * Percentual de redução da classificação para o tributo.
     * @returns {Decimal} valor em percentagem
     * @throws {ErroDominio} PercentualReducaoNaoEncontradoException se não há linha vigente
     */
    buscarPercentualReducao(idClassificacao: any, idTributo: any, data: any): Decimal;
    /**
     * Redutor de compra governamental. Sem tipo de ente o redutor é zero e a tabela não é lida.
     * @param {string | null} tipoEnteGovernamental
     * @returns {Decimal}
     * @throws {ErroDominio} RuntimeException se há ente e nenhuma linha vigente
     */
    buscarValorRedutorCompraGovernamental(tipoEnteGovernamental: string | null, data: any): Decimal;
    /** Histórico dos redutores, do início de vigência mais antigo para o mais recente. */
    listarRedutoresCompraGovernamental(): any[];
    /**
     * Percentual de transferência de CBS para o ente federativo.
     * @returns {Decimal}
     * @throws {ErroDominio} RuntimeException se não há linha vigente
     */
    buscarPercentualTransferenciaCbs(data: any): Decimal;
    /** Histórico das transferências de CBS, do início de vigência mais antigo para o mais recente. */
    listarTransferenciasCbs(): any[];
};
import { Decimal } from '../numerico/index.js';
