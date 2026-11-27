/**
 * Cálculo no modo normal com o aviso de dados simulados, que só é avaliado quando o cálculo termina.
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {import('./calculadora.js').OpcoesDoCalculo} opcoes
 */
export function calcularOperacao(entrada: import("./entrada.js").OperacaoDeEntrada, opcoes: import("./calculadora.js").OpcoesDoCalculo): {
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
                    [k: string]: import("../index.navegador.js").Decimal;
                };
                IBSCBSTot: {
                    vBCIBSCBS: import("../index.navegador.js").Decimal;
                    gIBS: {
                        gIBSUF: any;
                        gIBSMun: any;
                        vIBS: any;
                        vCredPres: import("../index.navegador.js").Decimal;
                        vCredPresCondSus: import("../index.navegador.js").Decimal;
                    };
                    gCBS: any;
                    gMono: any;
                    gEstornoCred: {
                        [k: string]: import("../index.navegador.js").Decimal;
                    };
                };
            };
        };
    };
    aliquotasAplicadas: any;
    avisoDadosSimulados: number;
};
/**
 * Cálculo no modo de observabilidade com o aviso de dados simulados.
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {Parameters<typeof calcularTributosComObservabilidade>[1]} opcoes
 */
export function calcularOperacaoComObservabilidade(entrada: import("./entrada.js").OperacaoDeEntrada, opcoes: Parameters<typeof calcularTributosComObservabilidade>[1]): {
    resultado: {
        oper: object | null;
        objetos: object[];
        total: object | null;
    };
    avisoDadosSimulados: number;
};
export { montarMonofasia } from "./monofasia.js";
export { totalizarOperacao } from "./totais.js";
export { MODELOS as REGRAS_DE_ESTRUTURA } from "./estrutura/regras.js";
import { calcularTributosComObservabilidade } from './observabilidade.js';
export { CAMPOS_DOS_COMPONENTES, ErroLeituraEntrada, converterOperacao, converterItem, lerOperacaoJson, dataDoFatoGerador } from "./entrada.js";
export { ENTES_GOVERNAMENTAIS, OPERACOES_GOVERNAMENTAIS } from "./entes-governamentais.js";
export { ELEMENTOS_DA_BASE, calcularBasesPorComponentes, possuiComponentes } from "./base-por-componentes.js";
export { determinarNomenclatura, validarNomenclaturaDoDocumento, validarVinculoTipoDfe } from "./documento-fiscal.js";
export { ANO_DAS_ALIQUOTAS_NOMINAIS, analisarAliquotaImpostoSeletivo, completarAliquotasNominais, normalizarItem, obterTratamentoClassificacao, prepararItem, validarAliquotasNominais, validarBaseCalculoComComponentes, validarBaseCalculoLegado, validarNcmNbs, validarQuantidadeEUnidade } from "./preparacao-item.js";
export { consolidarCompraGovernamental, criarTributacaoCompraGovernamental, valoresEfetivos } from "./compra-governamental.js";
export { montarGrupoIbsCbs, montarIbsCbs } from "./grupo-ibs-cbs.js";
export { IBS_HABILITADO_POR_PADRAO, calcularTributosDoItem } from "./tributos-do-item.js";
export { aliquotasAplicadasParaJson, calcularItem, calcularItemDetalhado, calcularTributos, calcularTributosDetalhado, prepararOperacao } from "./calculadora.js";
export { ErrosDoCalculo, calcularTributosComObservabilidade } from "./observabilidade.js";
export { AVISOS_DE_DADOS_SIMULADOS, avisoDeDadosSimulados } from "./aviso-dados-simulados.js";
export { MENSAGENS_EN, MENSAGENS_PT_BR } from "../validacao/index.js";
export { criarValidadorDeEstrutura, textoDoValorRejeitado, validarEstruturaDaOperacao } from "./estrutura/validacao.js";
