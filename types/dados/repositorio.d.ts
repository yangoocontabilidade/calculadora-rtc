/**
 * Repositório de consulta: uma função por consulta do cálculo e dos dados abertos, todas puras
 * em relação aos dados carregados e à data de referência (`yyyy-MM-dd`).
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarRepositorio(dados: import("./carregador.js").Dados): Readonly<{
    resolverAliquotasGerais: (local: any) => Record<"cbs" | "ibsEstadual" | "ibsMunicipal", import("../aliquotas/resolvedor.js").AliquotaResolvida>;
    resolverImpostoSeletivoAutomatico: (item: any) => {
        aliquotaAdValorem: import("../index.navegador.js").Decimal;
        situacao: string;
        fundamentacao: string;
        fonte: string | null;
    };
    resolverAliquotaFixa: (codigoClassificacao: any, componente: any, local: any) => import("../aliquotas/resolvedor.js").AliquotaResolvida;
    combustivel: (codigo: any) => any;
    codigosDeCombustivel: () => string[];
    resolverCbsAdRemDoCombustivel: (codigo: any, data: any) => import("../aliquotas/resolvedor.js").AliquotaResolvida;
    regraDoIbsSobreOValorDoCombustivel: (data: any) => {
        fundamentacao: string;
        fonte: string | null;
    };
    periodoDoIbsSobreOValorDoCombustivel: () => {
        inicio: string;
        fim: string;
    };
    listarSituacoesPorTributo(idTributo: any, data: any): any[];
    listarTratamentosPorSituacao(idSituacao: any, data: any): any[];
    listarTratamentosCbsIbs(codigo: any, data: any): any[];
    listarTratamentosImpostoSeletivo(codigo: any, data: any): any[];
    listarTratamentosPorCst(cst: any, siglasDeTributo: any, data: any): any[];
    buscarValidadeDfe(codigo: any, data: any): {
        ct: any;
        st: any;
        tt: any;
    };
    listarTiposDfeDaClassificacao(idClassificacao: any, data: any): Readonly<Record<string, any>>[];
    listarCstsComClassificacoes(conjunto: "CBS_IBS" | "IS", siglaNormalizada: string | null, data: any): any[];
    listarTiposDfeAgrupados(data: any): {
        tipo: Readonly<Record<string, any>>;
        grupo: Readonly<Record<string, any>>;
    }[];
    listarAtoresAgrupados(data: any, papel: any): {
        ator: Readonly<Record<string, any>>;
        grupo: Readonly<Record<string, any>>;
    }[];
    listarCodigosClassificacoesPorAtores(data: any, fornecedor: any, adquirente: any, siglaNormalizada: any): any[];
    listarFundamentacoes(data: any): any[];
    existeNcm: (codigo: any, data: any) => boolean;
    existeNbs: (codigo: any, data: any) => boolean;
    buscarDescricaoNcm: (codigo: any, limite: any, data: any) => string | null;
    buscarDescricaoNbs: (codigo: any, limite: any, data: any) => any;
    listarNcmsVigentes(data: any): {
        codigo: any;
        descricao: any;
    }[];
    listarNbsVigentes(data: any): any[];
    temNcmAplicavel: (ncmInformado: any, idClassificacao: any, data: any) => any;
    temExcecaoNcmAplicavel: (ncmInformado: any, idClassificacao: any, data: any) => any;
    temNcmAplicavelSemExcecao: (ncmInformado: any, idClassificacao: any, data: any) => any;
    classificacaoTemNcmAplicavel: (idClassificacao: any, data: any) => any;
    temNbsAplicavel: (nbsInformada: any, idClassificacao: any, data: any) => any;
    temExcecaoNbsAplicavel: (nbsInformada: any, idClassificacao: any, data: any) => any;
    temNbsAplicavelSemExcecao: (nbsInformada: any, idClassificacao: any, data: any) => any;
    classificacaoTemNbsAplicavel: (idClassificacao: any, data: any) => any;
    validarNcmAplicavel: (codigo: any, idClassificacao: any, codigoClassificacao: any, data: any, tributos: any) => boolean;
    validarNbsAplicavel: (codigo: any, idClassificacao: any, codigoClassificacao: any, data: any, tributos: any) => boolean;
    listarNbsAplicaveisPorClassificacao(idClassificacao: any, data: any): any[];
    listarCodigosClassificacoesVinculadasPorNbs(nbsInformada: any, data: any): any[];
    existeVinculoNbsParaClassificacao: (idClassificacao: any) => boolean;
    listarCodigosClassificacoesServicoSemVinculoNbs(data: any): any[];
    buscarCodigoUf(sigla: any): number;
    validarUf(sigla: any): void;
    listarUfs: () => readonly Readonly<Record<string, any>>[];
    validarMunicipio(codigoMunicipio: any, siglaUf: any): void;
    existeMunicipio: (codigoMunicipio: any, siglaUf: any) => boolean;
    listarMunicipiosPorUf: (siglaUf: any) => any[];
    buscarUfPorMunicipio(codigoMunicipio: any): any;
    buscarClassificacaoTributariaCbsIbs(codigo: any, data: any): {
        id: number;
        codigo: string;
        nomenclatura: string | null;
        cst: string;
    };
    buscarClassificacaoTributariaImpostoSeletivo(codigo: any, data: any): {
        id: any;
        codigo: any;
        nomenclatura: any;
        cst: any;
    };
    buscarClassificacaoTributariaParaCalculo(id: number): {
        id: any;
        codigo: any;
        tipoAliquota: any;
        inGrupoMonofasiaPadrao: any;
        inGrupoMonofasiaReten: any;
        inGrupoMonofasiaRet: any;
        inGrupoMonofasiaDiferimento: any;
        inGrupoReducao: any;
    };
    buscarTratamentoClassificacao(idClassificacao: any, data: any): {
        tratamentoId: number;
        classificacaoId: number;
        inIncompativelComSuspensao: boolean;
        inExigeGrupoDesoneracao: boolean;
    };
    buscarTratamentoTributario(id: any): any;
    existeCst: (cst: any, idTributo: any, data: any) => boolean;
    validarCst(cst: any, idTributo: any, data: any): void;
    consultarSituacaoTributariaPorCodigo(cst: any, idTributo: any, data: any): Readonly<Record<string, any>> | null;
    buscarTributoDaSituacao(idSituacao: any, data: any): any;
    buscarFundamentacaoClassificacao(idClassificacao: any, data: any): {
        textoCurto: string;
        memoriaCalculo: string | null;
    };
    buscarTipoDfePorTipo(tipoDoDocumento: number | null, data: any): Readonly<Record<string, any>> | null;
    buscarVinculosComTipoDfe(idClassificacao: any, data: any): any[];
    buscarUltimaVersaoDaBase(): Readonly<Record<string, any>>;
    buscarAliquotaReferencia(idTributo: number, data: string): import("../index.navegador.js").Decimal;
    buscarAliquotaPadrao(idTributo: number, codigoUf: number | null, municipio: number | null, data: string): {
        valorReferencia: import("../index.navegador.js").Decimal;
        valorPadrao: import("../index.navegador.js").Decimal | null;
        formaAplicacao: string | null;
        valorAplicavel: import("../index.navegador.js").Decimal;
    };
    buscarAliquotaAdValoremPorClassificacao(idTributo: any, idClassificacao: any, data: any): import("../index.navegador.js").Decimal | null;
    buscarAliquotaAdValoremServico: (nbs: any, idTributo: any, idClassificacao: any, data: any) => {
        valor: any;
    };
    buscarValorAdValoremServico(nbs: any, idTributo: any, idClassificacao: any, data: any): import("../index.navegador.js").Decimal | null;
    buscarAliquotaAdValoremProduto(ncm: any, idTributo: any, data: any): {
        valor: import("../index.navegador.js").Decimal | null;
    } | null;
    buscarAliquotaAdRemProduto(ncm: any, idTributo: any, data: any): {
        valor: import("../index.navegador.js").Decimal | null;
        unidadeMedida: string;
    } | null;
    existeNcmAdValorem(ncm: any, idTributo: any, data: any): boolean;
    existeNbsAdValorem(nbs: any, idTributo: any, data: any): boolean;
    buscarPercentualReducao(idClassificacao: any, idTributo: any, data: any): import("../index.navegador.js").Decimal;
    buscarValorRedutorCompraGovernamental(tipoEnteGovernamental: string | null, data: any): import("../index.navegador.js").Decimal;
    listarRedutoresCompraGovernamental(): any[];
    buscarPercentualTransferenciaCbs(data: any): import("../index.navegador.js").Decimal;
    listarTransferenciasCbs(): any[];
}>;
