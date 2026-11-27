/**
 * Grupo gIBSCBS. Nulo quando nenhum tributo foi calculado. O percentual de transferência da CBS
 * só é consultado quando há compra governamental, a única situação em que é usado.
 *
 * @param {{ cbs: object | null, ibsEstadual: object | null, ibsMunicipal: object | null }} saidas
 * @param {{ tpEnteGov: number | null, data: string, dados: object }} contexto
 */
export function montarGrupoIbsCbs({ cbs, ibsEstadual, ibsMunicipal }: {
    cbs: object | null;
    ibsEstadual: object | null;
    ibsMunicipal: object | null;
}, { tpEnteGov, data, dados }: {
    tpEnteGov: number | null;
    data: string;
    dados: object;
}): {
    vBC: any;
    gIBSUF: {
        [x: number]: any;
        gDif: {
            pDif: any;
            vDif: any;
        };
        gDevTrib: any;
        gRed: any;
        memoriaCalculo: any;
    };
    gIBSMun: {
        [x: number]: any;
        gDif: {
            pDif: any;
            vDif: any;
        };
        gDevTrib: any;
        gRed: any;
        memoriaCalculo: any;
    };
    vIBS: any;
    gCBS: {
        [x: number]: any;
        gDif: {
            pDif: any;
            vDif: any;
        };
        gDevTrib: any;
        gRed: any;
        memoriaCalculo: any;
    };
    gTribRegular: any;
    gTribCompraGov: import("./compra-governamental.js").TributacaoCompraGovernamental;
};
/**
 * Grupo IBSCBS do item. Com monofasia, o grupo gIBSCBS não é montado.
 * @param {{ cst: string, cClassTrib: string }} item
 */
export function montarIbsCbs(item: {
    cst: string;
    cClassTrib: string;
}, saidas: any, contexto: any): {
    CST: string;
    cClassTrib: string;
    indDoacao: any;
    gIBSCBS: {
        vBC: any;
        gIBSUF: {
            [x: number]: any;
            gDif: {
                pDif: any;
                vDif: any;
            };
            gDevTrib: any;
            gRed: any;
            memoriaCalculo: any;
        };
        gIBSMun: {
            [x: number]: any;
            gDif: {
                pDif: any;
                vDif: any;
            };
            gDevTrib: any;
            gRed: any;
            memoriaCalculo: any;
        };
        vIBS: any;
        gCBS: {
            [x: number]: any;
            gDif: {
                pDif: any;
                vDif: any;
            };
            gDevTrib: any;
            gRed: any;
            memoriaCalculo: any;
        };
        gTribRegular: any;
        gTribCompraGov: import("./compra-governamental.js").TributacaoCompraGovernamental;
    };
    gIBSCBSMono: {
        gMonoPadrao: any;
        gMonoReten: any;
        gMonoRet: any;
        gMonoDif: any;
        vTotIBSMonoItem: any;
        vTotCBSMonoItem: any;
    };
    gTransfCred: any;
    gAjusteCompet: any;
    gEstornoCred: any;
    gCredPresOper: any;
    gCredPresIBSZFM: any;
};
