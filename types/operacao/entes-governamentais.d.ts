/** @param {number | null} codigo */
export function codigoDoEnte(codigo: number | null): number;
/** @param {number | null} codigo */
export function codigoDaOperacaoGovernamental(codigo: number | null): number;
/**
 * Tipos de ente governamental pelo código, com o ente equivalente para o rateio da compra
 * governamental: o Distrito Federal equivale ao Estado; consórcio público e Comitê Gestor do IBS
 * equivalem ao Município.
 */
export const ENTES_GOVERNAMENTAIS: Readonly<{
    1: Readonly<{
        codigo: 1;
        descricao: "União";
        equivalente: "UNIAO";
    }>;
    2: Readonly<{
        codigo: 2;
        descricao: "Estado";
        equivalente: "ESTADO";
    }>;
    3: Readonly<{
        codigo: 3;
        descricao: "Distrito Federal";
        equivalente: "ESTADO";
    }>;
    4: Readonly<{
        codigo: 4;
        descricao: "Município";
        equivalente: "MUNICIPIO";
    }>;
    5: Readonly<{
        codigo: 5;
        descricao: "Consórcio Público";
        equivalente: "MUNICIPIO";
    }>;
    6: Readonly<{
        codigo: 6;
        descricao: "Comitê Gestor do IBS";
        equivalente: "MUNICIPIO";
    }>;
}>;
/** Tipos de operação com ente governamental pelo código. */
export const OPERACOES_GOVERNAMENTAIS: Readonly<{
    1: "Fornecimento com pagamento posterior";
    2: "Recebimento do pagamento com fornecimento já realizado";
    3: "Fornecimento com pagamento já realizado";
    4: "Recebimento do pagamento com fornecimento posterior";
    5: "Fornecimento e recebimento do pagamento concomitantes";
}>;
export function enteEquivalente(codigo: any): any;
