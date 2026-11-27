/**
 * Exige vínculo vigente entre a classificação e o tipo de documento. Sem documento, nada se exige.
 * @throws {ErroDominio} ClassificacaoTributariaNaoVinculadaTipoDfeException
 */
export function validarVinculoTipoDfe(dados: any, tipoDfe: any, classificacao: any, data: any): void;
/** Nomenclatura pela chave da sigla do DF-e e pelos anexos de NCM e NBS da classificação. */
export function nomenclaturaPorAnexos(chave: any, cClassTrib: any, temNcm: any, temNbs: any): "NBS" | "EXCECAO_NCM" | "EXCECAO_NBS" | "SEM" | "NCM" | "MISTO";
/**
 * Nomenclatura exigida pela classificação no documento: SEM, NCM, NBS, MISTO, EXCECAO_NCM ou EXCECAO_NBS.
 * @throws {ErroDominio} ClassificacaoTributariaNaoEncontradaException
 */
export function determinarNomenclatura(dados: any, tipoDfe: any, cClassTrib: any, data: any): "NBS" | "EXCECAO_NCM" | "EXCECAO_NBS" | "SEM" | "NCM" | "MISTO";
/**
 * Exigência e permissão de NCM ou NBS dirigidas pelo documento fiscal da operação.
 * @param {object} contexto
 * @param {ReturnType<typeof import('../dados/index.js').criarRepositorio>} contexto.dados
 * @param {{ id: number, sigla: string }} contexto.tipoDfe
 * @param {{ id: number, codigo: string }} contexto.classificacao
 * @param {string | null} contexto.ncm
 * @param {string | null} contexto.nbs
 * @param {string} contexto.data
 * @param {string} [contexto.modo]
 */
export function validarNomenclaturaDoDocumento({ dados, tipoDfe, classificacao, ncm, nbs, data, modo }: {
    dados: ReturnType<typeof import("../dados/index.js").criarRepositorio>;
    tipoDfe: {
        id: number;
        sigla: string;
    };
    classificacao: {
        id: number;
        codigo: string;
    };
    ncm: string | null;
    nbs: string | null;
    data: string;
    modo?: string;
}): void;
export const MODOS_DE_NOMENCLATURA: Readonly<{
    PERMISSIVO: "PERMISSIVO";
    RIGIDO: "RIGIDO";
}>;
export function admiteImpostoSeletivo(sigla: any): boolean;
