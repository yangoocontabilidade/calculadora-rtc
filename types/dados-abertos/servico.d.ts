/**
 * Serviço com as consultas de dados abertos do controlador oficial, uma função por rota.
 *
 * @param {object} dados repositório criado por `criarRepositorio`
 */
export function criarServicoDeDadosAbertos(dados: object): {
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
    /** Valores fixos no código do original, sem tabela de dados. */
    consultarTransferenciasIbs: () => {
        valor: Decimal;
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
    /**
     * Versão da aplicação e da base. A versão e o ambiente da aplicação vêm de quem usa o motor;
     * a da base é a última registrada nos dados. A data guardada com hora é lida só pela parte da
     * data, como faz o driver do original com o formato `yyyy-MM-dd`.
     * @param {{ versaoAplicacao?: string | null, perfis?: string[] }} [aplicacao]
     */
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
    /** Aviso de dados simulados das consultas que o enviam: caso geral a partir de 2027. */
    avisoPorData: (data: any) => 1;
};
import { Decimal } from '../numerico/index.js';
export const ID_CBS: 2;
export const ID_IBS_MUN: 4;
export const ID_IBS_UF: 3;
export const ID_IS: 1;
