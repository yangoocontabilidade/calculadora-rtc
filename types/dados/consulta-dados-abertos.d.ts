/**
 * Consultas usadas pelas rotas de dados abertos, sobre as tabelas e os índices carregados.
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarConsultasDeDadosAbertos({ tabelas, indices }: import("./carregador.js").Dados): {
    /** Situações vinculadas ao tributo na data, na ordem da tabela de vínculos. */
    listarSituacoesPorTributo(idTributo: any, data: any): any[];
    /** Classificações da situação (consulta obsoleta por id), por código. */
    listarTratamentosPorSituacao(idSituacao: any, data: any): any[];
    /**
     * Classificações de CBS e IBS com os percentuais de redução vigentes de cada tributo. A
     * vigência da situação não é testada, como no original.
     */
    listarTratamentosCbsIbs(codigo: any, data: any): any[];
    /** Classificações do Imposto Seletivo, por código. */
    listarTratamentosImpostoSeletivo(codigo: any, data: any): any[];
    /** Classificações do CST cuja situação tem vínculo vigente com tributo de uma das siglas. */
    listarTratamentosPorCst(cst: any, siglasDeTributo: any, data: any): any[];
    /** Primeira linha de validade do DF-e da classificação de CBS e IBS, ou nulo. */
    buscarValidadeDfe(codigo: any, data: any): {
        ct: any;
        st: any;
        tt: any;
    };
    /** Tipos de DF-e vinculados à classificação na data, na ordem da tabela de vínculos. */
    listarTiposDfeDaClassificacao(idClassificacao: any, data: any): Readonly<Record<string, any>>[];
    /**
     * Situações e classificações distintas para as listagens aninhadas. Sem sigla de DF-e, todas
     * as classificações das situações com o tributo; com sigla, só as vinculadas ao DF-e.
     * @param {'CBS_IBS' | 'IS'} conjunto
     * @param {string | null} siglaNormalizada
     */
    listarCstsComClassificacoes(conjunto: "CBS_IBS" | "IS", siglaNormalizada: string | null, data: any): any[];
    /** Tipos de DF-e vigentes com seu grupo, por grupo e por tipo. */
    listarTiposDfeAgrupados(data: any): {
        tipo: Readonly<Record<string, any>>;
        grupo: Readonly<Record<string, any>>;
    }[];
    /** Atores vigentes com seu grupo, opcionalmente só os que têm vínculo no papel informado. */
    listarAtoresAgrupados(data: any, papel: any): {
        ator: Readonly<Record<string, any>>;
        grupo: Readonly<Record<string, any>>;
    }[];
    /** Códigos das classificações vigentes admitidas para os atores e o DF-e informados. */
    listarCodigosClassificacoesPorAtores(data: any, fornecedor: any, adquirente: any, siglaNormalizada: any): any[];
    /** Fundamentações vigentes com a classificação, a situação e o texto legal, pelo código da classificação. */
    listarFundamentacoes(data: any): any[];
};
