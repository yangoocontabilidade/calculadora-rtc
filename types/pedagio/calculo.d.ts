/**
 * Calcula a CBS e o IBS do pedágio. O original calcula os trechos em paralelo; havendo falha em
 * mais de um, o motor relata a do primeiro trecho na ordem de entrada. Os trechos saem em ordem
 * crescente de número.
 *
 * @param {object} entrada pedágio já convertido (`dataHoraEmissao`, `codigoMunicipioOrigem`,
 *   `ufMunicipioOrigem`, `cst`, `cClassTrib`, `baseCalculo`, `trechos`)
 * @param {object} dados repositório de consultas
 * @throws {import('../erros/index.js').ErroDominio} número de trecho repetido, município inválido
 *   ou alíquota não encontrada
 */
export function calcularPedagio(entrada: object, dados: object): {
    dataHoraEmissao: any;
    municipioOrigem: any;
    ufMunicipioOrigem: any;
    cst: any;
    cClassTrib: any;
    baseCalculo: any;
    extensaoTotal: any;
    trechos: any;
    total: {
        cbsTotal: {
            baseCalculo: any;
            valorApurado: any;
            valorDevido: any;
            valorTributo: any;
        };
        ibsEstadualTotal: {
            baseCalculo: any;
            valorApurado: any;
            valorDevido: any;
            valorTributo: any;
        };
        ibsMunicipalTotal: {
            baseCalculo: any;
            valorApurado: any;
            valorDevido: any;
            valorTributo: any;
        };
    };
};
/**
 * Mesmo cálculo de {@link calcularPedagio}, devolvendo também as alíquotas gerais aplicadas a cada
 * trecho, com a situação e a fundamentação de cada uma.
 */
export function calcularPedagioDetalhado(entrada: any, dados: any): {
    resultado: {
        dataHoraEmissao: any;
        municipioOrigem: any;
        ufMunicipioOrigem: any;
        cst: any;
        cClassTrib: any;
        baseCalculo: any;
        extensaoTotal: any;
        trechos: any;
        total: {
            cbsTotal: {
                baseCalculo: any;
                valorApurado: any;
                valorDevido: any;
                valorTributo: any;
            };
            ibsEstadualTotal: {
                baseCalculo: any;
                valorApurado: any;
                valorDevido: any;
                valorTributo: any;
            };
            ibsMunicipalTotal: {
                baseCalculo: any;
                valorApurado: any;
                valorDevido: any;
                valorTributo: any;
            };
        };
    };
    aliquotasAplicadas: any;
};
/** Aviso de dados simulados do pedágio: caso geral a partir de 2027, senão nenhum. */
export function avisoDeDadosSimuladosDoPedagio(entrada: any): 1;
export function extensaoTotal(trechos: any): any;
