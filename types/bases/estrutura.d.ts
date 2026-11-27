export const MODELOS_DAS_BASES: Readonly<{
    BaseCalculoISMercadoriasInput: any[];
    BaseCalculoCibsInput: any[];
    NfseBaseCalculoInput: any[];
    BaseCalculoUnificadaInput: ({
        campo: string;
        regras: {
            anotacao: string;
        }[];
        tipo?: undefined;
    } | {
        campo: string;
        regras: any[];
        tipo: string;
    })[];
    ComponentesBaseCalculoInput: any;
    BaseCalculoUnificadaNfseInput: ({
        campo: string;
        regras: {
            anotacao: string;
        }[];
        lista?: undefined;
        tipo?: undefined;
    } | {
        campo: string;
        regras: any[];
        lista: string;
        tipo?: undefined;
    } | {
        campo: string;
        regras: any[];
        tipo: string;
        lista?: undefined;
    })[];
    DocumentoAjusteNfseInput: {
        campo: string;
        regras: {
            anotacao: string;
        }[];
    }[];
    LocacaoNfseInput: {
        campo: string;
        regras: {
            anotacao: string;
        }[];
    }[];
}>;
