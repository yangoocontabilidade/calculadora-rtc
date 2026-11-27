export * from "./index.navegador.js";
export function calcularOperacao(entrada: import("./operacao/entrada.js").OperacaoDeEntrada, opcoes?: OpcoesComDadosOpcionais): {
    resultado: {
        oper: {
            gCompraGov: {
                tpEnteGov: any;
                pRedutor: any;
                tpOperGov: any;
            };
        };
        objetos: any;
        total: {
            tribCalc: {
                ISTot: {
                    [k: string]: import("./index.navegador.js").Decimal;
                };
                IBSCBSTot: {
                    vBCIBSCBS: import("./index.navegador.js").Decimal;
                    gIBS: {
                        gIBSUF: any;
                        gIBSMun: any;
                        vIBS: any;
                        vCredPres: import("./index.navegador.js").Decimal;
                        vCredPresCondSus: import("./index.navegador.js").Decimal;
                    };
                    gCBS: any;
                    gMono: any;
                    gEstornoCred: {
                        [k: string]: import("./index.navegador.js").Decimal;
                    };
                };
            };
        };
    };
    aliquotasAplicadas: any;
    avisoDadosSimulados: number;
};
export function calcularOperacaoComObservabilidade(entrada: import("./operacao/entrada.js").OperacaoDeEntrada, opcoes?: OpcoesComDadosOpcionais): {
    resultado: {
        oper: object | null;
        objetos: object[];
        total: object | null;
    };
    avisoDadosSimulados: number;
};
export function calcularTributos(entrada: import("./operacao/entrada.js").OperacaoDeEntrada, opcoes?: OpcoesComDadosOpcionais): {
    oper: object | null;
    objetos: object[];
    total: object;
};
export function calcularTributosComObservabilidade(entrada: import("./operacao/entrada.js").OperacaoDeEntrada, opcoes?: OpcoesComDadosOpcionais): {
    oper: object | null;
    objetos: object[];
    total: object | null;
};
export function calcularPedagioDaEntrada(entrada: Record<string, any>, opcoes?: {
    dados?: Repositorio | null;
    validar?: boolean;
    mensagens?: Record<string, string>;
}): {
    resultado: ReturnType<typeof import("./pedagio/calculo.js").calcularPedagio>;
    aliquotasAplicadas: object[];
    avisoDadosSimulados: number | null;
};
export function criarServicoDeDadosAbertos(dados?: Repositorio | null): {
    consultarUfs: () => any;
    consultarMunicipiosPorSiglaUf: (siglaUf: any) => any;
    consultarSituacoesTributarias: (idTributo: any, data: any) => any;
    consultarClassificacoesPorIdSituacao: (idSituacao: any, data: any) => any;
    consultarClassificacoesPorCst: (cst: any, siglasDeTributo: any, data: any) => any;
    consultarClassificacoesCbsIbs: (data: any) => any;
    consultarClassificacoesCbsIbsPorAtores(data: any, fornecedor: any, adquirente: any, siglaDfe: any): any;
    consultarClassificacaoCbsIbsPorCodigo(cClassTrib: any, data: any): {
        indicaApropriacaoCreditoAdquirenteCbs: boolean;
        indicaApropriacaoCreditoAdquirenteIbs: boolean;
        indicaCreditoPresumidoFornecedor: boolean;
        indicaCreditoPresumidoAdquirente: boolean;
        creditoOperacaoAntecedente: any;
        percentualReducaoCbs: any;
        percentualReducaoIbsUf: any;
        percentualReducaoIbsMun: any;
        tipoReceitaBrutaSimplesNacional: any;
        tiposDfeClassificacao: any;
        dataAtualizacao: string;
        codigo: any;
        descricao: any;
        tipoAliquota: any;
        nomenclatura: any;
        descricaoTratamentoTributario: any;
        incompativelComSuspensao: boolean;
        exigeGrupoDesoneracao: boolean;
        possuiPercentualReducao: boolean;
    };
    consultarClassificacaoIsPorCodigo(cClassTrib: any, data: any): any;
    consultarClassificacoesImpostoSeletivo: (data: any) => any;
    consultarNcm(ncm: any, data: any): {
        tributadoPeloImpostoSeletivo: boolean;
        temAliquotaAdValorem: boolean;
        temAliquotaAdRem: boolean;
        aliquotaAdValorem: any;
        aliquotaAdRem: any;
        capitulo: any;
        posicao: any;
        subposicao: any;
        item: any;
        subitem: any;
        unidade: any;
    };
    consultarNbs(nbs: any, data: any): {
        tributadoPeloImpostoSeletivo: boolean;
        temAliquotaAdValorem: boolean;
        aliquotaAdValorem: any;
        capitulo: any;
        posicao: any;
        subposicao1: any;
        subposicao2: any;
        item: any;
    };
    listarNbs: (data: any) => any;
    consultarFundamentacoesLegais(data: any): {
        codigoClassificacaoTributaria: any;
        descricaoClassificacaoTributaria: any;
        codigoSituacaoTributaria: any;
        descricaoSituacaoTributaria: any;
        conjuntoTributo: string;
        texto: any;
        textoCurto: any;
        referenciaNormativa: any;
    }[];
    consultarAliquota(idTributo: any, codigoUf: any, codigoMunicipio: any, data: any): {
        aliquotaReferencia: any;
        aliquotaPropria: any;
        formaAplicacao: any;
    };
    consultarValidadeDfe(siglaDfe: any, cClassTrib: any, data: any): {
        siglaDfeInformado: any;
        validoParaSiglaDfeInformado: any;
        nomenclatura: any;
        exigeGrupoTributacaoRegular: boolean;
        permiteDiferimento: boolean;
        possibilidadeCreditoPresumido: boolean;
        exigeGrupoIbsCbs: boolean;
    };
    consultarCstsComClassificacoesCbsIbs(siglaDfe: any, data: any): any[];
    consultarCstsComClassificacoesIs(siglaDfe: any, data: any): any[];
    consultarRedutoresCompraGovernamental: () => any;
    consultarTransferenciasCbs: () => any;
    consultarTransferenciasIbs: () => {
        valor: import("./index.navegador.js").Decimal;
        inicioVigencia: string;
        fimVigencia: string;
    }[];
    listarNbsAplicaveisPorClassificacao(cClassTrib: any, data: any): any;
    listarClassificacoesPorNbs(nbs: any, data: any): any[];
    validarNbsAplicavel(cClassTrib: any, nbs: any, data: any): {
        cClassTrib: any;
        nbs: any;
        dataOcorrenciaFatoGerador: any;
        valido: boolean;
    };
    validarNcmAplicavel(cClassTrib: any, ncm: any, data: any): {
        cClassTrib: any;
        ncm: any;
        dataOcorrenciaFatoGerador: any;
        valido: boolean;
    };
    consultarTiposDfeAgrupados(data: any): any[];
    consultarNomenclatura(siglaDfe: any, cClassTrib: any, data: any): {
        siglaDfe: any;
        cClassTrib: any;
        data: any;
        nomenclatura: string;
        obrigatorio: boolean;
        ncmOpcional: boolean;
        nbsOpcional: boolean;
    };
    consultarAtoresAgrupados(data: any, papel: any): any[];
    consultarNcmsVigentes: (data: any) => any;
    consultarVersao({ versaoAplicacao, perfis }?: {
        versaoAplicacao?: string | null;
        perfis?: string[];
    }): {
        versaoApp: any;
        descricaoVersaoApp: any;
        versaoDb: any;
        descricaoVersaoDb: any;
        dataVersaoDb: any;
        ambiente: string;
    };
    avisoPorData: (data: any) => 1;
};
export type Repositorio = ReturnType<typeof dadosEmbutidos>;
/**
 * Opções do cálculo com `dados` opcional.
 */
export type OpcoesComDadosOpcionais = Omit<import("./operacao/calculadora.js").OpcoesDoCalculo, "dados"> & {
    dados?: Repositorio | null;
    baseUrl?: string;
};
import { dadosEmbutidos } from './dados/embutidos.js';
export { carregarDadosEmbutidos, dadosEmbutidos, PASTA_DOS_DADOS } from "./dados/embutidos.js";
