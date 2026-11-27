/**
 * Monta o mapa de variáveis de um estágio a partir dos valores atuais do cálculo. Valor ausente
 * vira zero; variável que o estágio não prevê fica de fora.
 *
 * @param {readonly string[]} variaveisDoEstagio
 * @param {Readonly<Record<string, Decimal | null | undefined>>} valores
 * @returns {Map<string, Decimal>}
 */
export function montarMapaDoEstagio(variaveisDoEstagio: readonly string[], valores: Readonly<Record<string, Decimal | null | undefined>>): Map<string, Decimal>;
/** Texto com algum caractere que não seja espaço; nulo e texto vazio não contam. */
export function expressaoPreenchida(texto: any): boolean;
/**
 * Avalia a expressão no estágio. Não protege contra expressão nula ou vazia: o chamador decide
 * se a expressão é opcional naquele estágio.
 *
 * @param {string} texto
 * @param {readonly string[]} variaveisDoEstagio
 * @param {Readonly<Record<string, Decimal | null | undefined>>} valores
 * @returns {Decimal}
 */
export function avaliarNoEstagio(texto: string, variaveisDoEstagio: readonly string[], valores: Readonly<Record<string, Decimal | null | undefined>>): Decimal;
/** Nomes das variáveis que as expressões dos tratamentos tributários podem usar. */
export const VARIAVEIS: Readonly<{
    BASE_CALCULO: "baseCalculo";
    IMPOSTO_SELETIVO_CALCULADO: "impostoSeletivoCalculado";
    BASE_CALCULO_INFORMADA: "baseCalculoInformada";
    IMPOSTO_SELETIVO_INFORMADO: "impostoSeletivoInformado";
    ALIQUOTA_EFETIVA: "aliquotaEfetiva";
    REDUTOR: "redutor";
    AJUSTE: "ajuste";
    ALIQUOTA_AD_REM: "aliquotaAdRem";
    ALIQUOTA_AD_VALOREM: "aliquotaAdValorem";
    ALIQUOTA_REFERENCIA: "aliquotaReferencia";
    ALIQUOTA_PADRAO_OU_REFERENCIA: "aliquotaPadraoOuReferencia";
    PERCENTUAL_REDUCAO: "percentualReducao";
    PERCENTUAL_REDUCAO_COMPRA_GOV: "pRedutorCompraGov";
    ALIQUOTA: "aliquota";
    QUANTIDADE: "quantidade";
    TRIBUTO_CALCULADO: "tributoCalculado";
    PERCENTUAL_DIFERIMENTO: "percentualDiferimento";
    ALIQUOTA_AD_REM_PRINCIPAL: "aliquotaAdRemPrincipal";
    ALIQUOTA_AD_REM_SECUNDARIA: "aliquotaAdRemSecundaria";
    VARIACAO_PONTO_PERCENTUAL: "variacaoPontoPercentual";
    PERCENTUAL_BIOCOMBUSTIVEL: "pBio";
}>;
export const VOCABULARIO: Set<"baseCalculo" | "pBio" | "aliquotaAdRemSecundaria" | "impostoSeletivoCalculado" | "baseCalculoInformada" | "impostoSeletivoInformado" | "aliquotaEfetiva" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "pRedutorCompraGov" | "aliquota" | "quantidade" | "tributoCalculado" | "percentualDiferimento" | "aliquotaAdRemPrincipal" | "variacaoPontoPercentual">;
/**
 * Variáveis disponíveis em cada estágio de expressão de CBS e IBS. Uma variável fora do estágio
 * não entra no mapa e a expressão que a usa falha na avaliação.
 */
export const ESTAGIOS_CBS_IBS: Readonly<{
    aliquota: readonly ("pBio" | "aliquotaAdRemSecundaria" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "aliquota" | "quantidade" | "percentualDiferimento" | "aliquotaAdRemPrincipal" | "variacaoPontoPercentual")[];
    aliquotaEfetiva: readonly ("pBio" | "aliquotaAdRemSecundaria" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "pRedutorCompraGov" | "aliquota" | "quantidade" | "percentualDiferimento" | "aliquotaAdRemPrincipal" | "variacaoPontoPercentual")[];
    baseCalculo: readonly ("pBio" | "aliquotaAdRemSecundaria" | "impostoSeletivoCalculado" | "baseCalculoInformada" | "impostoSeletivoInformado" | "aliquotaEfetiva" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "aliquota" | "quantidade" | "percentualDiferimento" | "aliquotaAdRemPrincipal" | "variacaoPontoPercentual")[];
    tributoCalculado: readonly ("baseCalculo" | "pBio" | "aliquotaAdRemSecundaria" | "impostoSeletivoCalculado" | "baseCalculoInformada" | "impostoSeletivoInformado" | "aliquotaEfetiva" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "aliquota" | "quantidade" | "percentualDiferimento" | "aliquotaAdRemPrincipal" | "variacaoPontoPercentual")[];
    tributoDevido: readonly ("baseCalculo" | "pBio" | "aliquotaAdRemSecundaria" | "impostoSeletivoCalculado" | "baseCalculoInformada" | "impostoSeletivoInformado" | "aliquotaEfetiva" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "aliquota" | "quantidade" | "tributoCalculado" | "percentualDiferimento" | "aliquotaAdRemPrincipal" | "variacaoPontoPercentual")[];
    percentualDiferimento: readonly ("baseCalculo" | "impostoSeletivoCalculado" | "baseCalculoInformada" | "impostoSeletivoInformado" | "aliquotaEfetiva" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "aliquota" | "quantidade" | "tributoCalculado")[];
    valorDiferimento: readonly ("baseCalculo" | "impostoSeletivoCalculado" | "baseCalculoInformada" | "impostoSeletivoInformado" | "aliquotaEfetiva" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "aliquota" | "quantidade" | "tributoCalculado" | "percentualDiferimento")[];
}>;
/** Estágios do Imposto Seletivo: alíquota e alíquota efetiva não são avaliadas. */
export const ESTAGIOS_IMPOSTO_SELETIVO: Readonly<{
    baseCalculo: readonly ("impostoSeletivoCalculado" | "baseCalculoInformada" | "impostoSeletivoInformado" | "aliquotaEfetiva" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "aliquota" | "quantidade")[];
    tributoCalculado: readonly ("baseCalculo" | "impostoSeletivoCalculado" | "baseCalculoInformada" | "impostoSeletivoInformado" | "aliquotaEfetiva" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "aliquota" | "quantidade")[];
    tributoDevido: readonly ("baseCalculo" | "impostoSeletivoCalculado" | "baseCalculoInformada" | "impostoSeletivoInformado" | "aliquotaEfetiva" | "redutor" | "ajuste" | "aliquotaAdRem" | "aliquotaAdValorem" | "aliquotaReferencia" | "aliquotaPadraoOuReferencia" | "percentualReducao" | "aliquota" | "quantidade" | "tributoCalculado")[];
}>;
import { Decimal } from '../numerico/index.js';
