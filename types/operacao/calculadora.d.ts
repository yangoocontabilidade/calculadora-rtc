/**
 * Opções do cálculo da operação.
 * @typedef {object} OpcoesDoCalculo
 * @property {ReturnType<typeof import('../dados/index.js').criarRepositorio>} dados
 * @property {boolean} [ibsHabilitado] calcula sempre o IBS; o padrão é o do perfil local do original (verdadeiro)
 * @property {import("./tributos-do-item.js").MontarMemoria | null} [montarMemoria] ausente usa a memória padrão; null desliga
 * @property {import('./observabilidade.js').ValidadorDeEstrutura | null} [validador] validação de estrutura da
 *   entrada; ausente usa a equivalente às anotações do original, null desliga
 */
/** Validador informado nas opções, o padrão quando ausente, ou nulo quando desligado. */
export function validadorDasOpcoes(opcoes: any): any;
/** Cópia rasa da operação com a UF resolvida pelo município quando não foi informada. */
export function resolverLocalidade(entrada: any, dados: any): any;
/**
 * Validações da operação que antecedem os itens: números de item, UF, município, data do fato
 * gerador e tipo de documento fiscal.
 *
 * @param {object} entrada operação lida por `lerOperacaoJson`
 * @param {object} dados repositório
 * @returns {{ operacao: object, data: string, tipoDfe: object | null }}
 */
export function prepararOperacao(entrada: object, dados: object): {
    operacao: object;
    data: string;
    tipoDfe: object | null;
};
/** Grupo oper do resultado: a compra governamental com o redutor vigente. */
export function montarOperacaoDeConsumo(operacao: any, data: any, dados: any): {
    gCompraGov: {
        tpEnteGov: any;
        pRedutor: any;
        tpOperGov: any;
    };
};
/** Tributos de um item: preparação e cálculo. */
export function calcularItem({ operacao, item, data, tipoDfe }: {
    operacao: any;
    item: any;
    data: any;
    tipoDfe: any;
}, opcoes: any): {
    IS: object | null;
    IBSCBS: object;
};
/** Tributos do item com as alíquotas aplicadas e a indicação de cálculo simulado. */
export function calcularItemDetalhado({ operacao, item, data, tipoDfe }: {
    operacao: any;
    item: any;
    data: any;
    tipoDfe: any;
}, opcoes: any): {
    tribCalc: {
        IS: object | null;
        IBSCBS: object;
    };
    aliquotasAplicadas: any;
    monofasia: any;
    impostoSeletivo: {
        aliquotaAdValorem: import("../index.navegador.js").Decimal | null;
        aliquotaAdRem: import("../index.navegador.js").Decimal | null;
        unidadeMedida: string | null;
    };
    simulado: any;
};
/** Ordem crescente de nObj com nulos primeiro; a ordenação é estável. */
export function compararNumeroDoObjeto(a: any, b: any): number;
/**
 * Calcula os tributos da operação no modo normal. A estrutura da entrada é validada antes de tudo;
 * depois, o primeiro erro interrompe o cálculo e, com vários itens inválidos, vale o erro do
 * primeiro item na ordem de entrada.
 *
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {OpcoesDoCalculo} opcoes
 * @returns {{ oper: object | null, objetos: object[], total: object }} resultado com os nomes de campo do ROC
 * @throws {ErroEstruturaEntrada} violações de estrutura
 */
export function calcularTributos(entrada: import("./entrada.js").OperacaoDeEntrada, opcoes: OpcoesDoCalculo): {
    oper: object | null;
    objetos: object[];
    total: object;
};
/**
 * Mesmo cálculo de {@link calcularTributos}, devolvendo também as alíquotas gerais aplicadas a
 * cada item, com a situação e a fundamentação de cada uma.
 *
 * @param {import('./entrada.js').OperacaoDeEntrada} entrada
 * @param {OpcoesDoCalculo} opcoes
 */
export function calcularTributosDetalhado(entrada: import("./entrada.js").OperacaoDeEntrada, opcoes: OpcoesDoCalculo): {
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
};
export function aliquotasAplicadasParaJson(nObj: any, aliquotas: any, impostoSeletivo?: any, monofasia?: any): {
    impostoSeletivo: {
        adValorem: any;
        adRem: any;
        situacao: any;
        fundamentacao: any;
        fonte: any;
    };
    monofasia: any;
    nObj: any;
};
/**
 * Opções do cálculo da operação.
 */
export type OpcoesDoCalculo = {
    dados: ReturnType<typeof import("../dados/index.js").criarRepositorio>;
    /**
     * calcula sempre o IBS; o padrão é o do perfil local do original (verdadeiro)
     */
    ibsHabilitado?: boolean;
    /**
     * ausente usa a memória padrão; null desliga
     */
    montarMemoria?: import("./tributos-do-item.js").MontarMemoria | null;
    /**
     * validação de estrutura da
     * entrada; ausente usa a equivalente às anotações do original, null desliga
     */
    validador?: import("./observabilidade.js").ValidadorDeEstrutura | null;
};
