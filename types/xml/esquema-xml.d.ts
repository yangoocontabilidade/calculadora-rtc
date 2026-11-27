/**
 * Documentos de geração. `compraGovernamental` indica se o grupo `ide/gCompraGov` é emitido e
 * com quais elementos; `itens` diz como os objetos do ROC viram itens.
 */
export const DOCUMENTOS: Readonly<{
    nfe: {
        raiz: string;
        namespace: string;
        compraGovernamental: string[];
        itens: {
            forma: string;
            atributo: string;
            imposto: {
                nome: any;
                tipo: any;
            }[];
        };
        total: {
            nome: any;
            tipo: any;
        }[];
    };
    nfce: {
        raiz: string;
        namespace: string;
        compraGovernamental: any;
        itens: {
            forma: string;
            atributo: string;
            imposto: {
                nome: any;
                tipo: any;
            }[];
        };
        total: {
            nome: any;
            tipo: any;
        }[];
    };
    cte: {
        raiz: string;
        namespace: string;
        compraGovernamental: string[];
        itens: {
            forma: string;
            tributacao: {
                nome: any;
            }[];
        };
        total: any;
    };
    'cte-simplificado': {
        raiz: string;
        namespace: string;
        compraGovernamental: string[];
        itens: {
            forma: string;
            tributacao: {
                nome: any;
            }[];
        };
        total: any;
    };
    bpe: {
        raiz: string;
        namespace: string;
        compraGovernamental: string[];
        itens: {
            forma: string;
            tributacao: {
                nome: any;
            }[];
        };
        total: any;
    };
    'bpe-tm': {
        raiz: string;
        namespace: string;
        compraGovernamental: string[];
        itens: {
            forma: string;
            tributacao: {
                nome: any;
            }[];
        };
        total: {
            nome: any;
            tipo: any;
        }[];
    };
    nf3e: {
        raiz: string;
        namespace: string;
        compraGovernamental: string[];
        itens: {
            forma: string;
            tributacao: {
                nome: any;
            }[];
        };
        total: {
            nome: any;
            tipo: any;
        }[];
    };
}>;
/** Documentos que o original lista: todos validam, e só a NFS-e não é gerada. */
export const TIPOS_DE_DOCUMENTO: readonly {
    mnemonico: string;
    nome: string;
    versaoNotaTecnica: string;
    geracao: boolean;
}[];
