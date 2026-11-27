/**
 * Constrói, uma única vez, as estruturas de consulta a partir das tabelas carregadas. Cada
 * grupo preserva a ordem de leitura da tabela, que é o desempate adotado onde o sistema oficial
 * não define ordem.
 *
 * @param {Tabelas} tabelas
 */
export function construirIndices(tabelas: Tabelas): Readonly<{
    versoesDaBase: readonly Readonly<Record<string, any>>[];
    ufsPorSigla: Map<any, any>;
    ufsPorCodigo: Map<any, any>;
    municipiosPorCodigo: Map<any, any>;
    municipiosPorSiglaDaUf: Map<unknown, any[]>;
    ncmPorCodigo: Map<any, any>;
    nbsPorCodigo: Map<any, any>;
    ncmsDeOitoDigitos: any[];
    nbsDeNoveDigitos: any[];
    aplicabilidadeNcm: {
        porClassificacao: Map<any, any>;
        excecoesPorVinculo: Map<unknown, any[]>;
    };
    aplicabilidadeNbs: {
        porClassificacao: Map<any, any>;
        excecoesPorVinculo: Map<unknown, any[]>;
    };
    classificacoesPorId: Map<any, any>;
    classificacoesPorCodigo: Map<unknown, any[]>;
    situacoesPorId: Map<any, any>;
    situacoesPorCodigo: Map<unknown, any[]>;
    tributosPorId: Map<any, any>;
    vinculosDeTributoPorSituacao: Map<unknown, any[]>;
    tratamentosPorId: Map<any, any>;
    tratamentosDaClassificacao: Map<unknown, any[]>;
    fundamentacoesDaClassificacao: Map<unknown, any[]>;
    fundamentacoesLegaisPorId: Map<any, any>;
    tiposDfePorTipo: Map<unknown, any[]>;
    vinculosDfeDaClassificacao: Map<unknown, any[]>;
    referenciasPorTributo: Map<unknown, any[]>;
    padroesPorReferencia: Map<unknown, any[]>;
    adValoremPorId: Map<any, any>;
    adValoremPorTributoEClassificacao: Map<unknown, any[]>;
    adRemPorId: Map<any, any>;
    unidadesDeMedidaPorId: Map<any, any>;
    servicoAdValorem: {
        prefixos: {
            candidatas(codigo: string | null | undefined): any[];
        };
        excecoesPorAliquota: Map<unknown, any[]>;
    };
    produtoAdValorem: {
        prefixos: {
            candidatas(codigo: string | null | undefined): any[];
        };
        excecoesPorAliquota: Map<unknown, any[]>;
    };
    produtoAdRem: {
        prefixos: {
            candidatas(codigo: string | null | undefined): any[];
        };
        excecoesPorAliquota: Map<unknown, any[]>;
    };
    percentuaisDeReducao: Map<unknown, any[]>;
    redutoresPorInicio: any[];
    transferenciasCbsPorInicio: any[];
}>;
export type Linha = Readonly<Record<string, any>>;
export type Tabelas = Readonly<Record<string, ReadonlyArray<Linha>>>;
