/**
 * Grupo gIBSCBSMono do item, ou nulo se nenhum subgrupo existe. Os totais do item seguem a nota
 * técnica: monofásico mais retenção menos diferimento. Na venda com diferimento integral
 * (620003) só há o subgrupo do diferimento, e a calculadora oficial apresentaria total negativo;
 * o total fica em zero.
 *
 * @param {object | null} cbs saída da CBS
 * @param {object | null} ibsEstadual saída do IBS estadual
 */
export function montarMonofasia(cbs: object | null, ibsEstadual: object | null): {
    gMonoPadrao: any;
    gMonoReten: any;
    gMonoRet: any;
    gMonoDif: any;
    vTotIBSMonoItem: any;
    vTotCBSMonoItem: any;
};
