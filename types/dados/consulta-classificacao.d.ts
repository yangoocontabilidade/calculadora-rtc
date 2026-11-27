/**
 * Consultas de classificação tributária, tratamento, situação tributária (CST), fundamentação
 * legal, tipo de documento fiscal e versão da base.
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarConsultasDeClassificacao({ tabelas, indices }: import("./carregador.js").Dados): {
    /**
     * Classificação tributária de CBS e IBS pelo código (cClassTrib), vigente na data junto com
     * sua situação e o vínculo da situação com o tributo.
     * @returns {{ id: number, codigo: string, nomenclatura: string | null, cst: string }}
     * @throws {ErroDominio} ClassificacaoTributariaNaoEncontradaException
     */
    buscarClassificacaoTributariaCbsIbs(codigo: any, data: any): {
        id: number;
        codigo: string;
        nomenclatura: string | null;
        cst: string;
    };
    /**
     * Classificação tributária do Imposto Seletivo pelo código.
     * @throws {ErroDominio} ClassificacaoTributariaNaoEncontradaException
     */
    buscarClassificacaoTributariaImpostoSeletivo(codigo: any, data: any): {
        id: any;
        codigo: any;
        nomenclatura: any;
        cst: any;
    };
    /**
     * Dados da classificação usados no cálculo. Não testa vigência.
     * @param {number} id
     * @throws {ErroDominio} ClassificacaoTributariaNaoEncontradaException
     */
    buscarClassificacaoTributariaParaCalculo(id: number): {
        id: any;
        codigo: any;
        tipoAliquota: any;
        inGrupoMonofasiaPadrao: any;
        inGrupoMonofasiaReten: any;
        inGrupoMonofasiaRet: any;
        inGrupoMonofasiaDiferimento: any;
        inGrupoReducao: any;
    };
    /**
     * Tratamento ligado à classificação na data. A vigência do tratamento não é testada.
     * @returns {{ tratamentoId: number, classificacaoId: number, inIncompativelComSuspensao: boolean, inExigeGrupoDesoneracao: boolean }}
     * @throws {ErroDominio} TratamentoClassificacaoNaoEncontradoException
     */
    buscarTratamentoClassificacao(idClassificacao: any, data: any): {
        tratamentoId: number;
        classificacaoId: number;
        inIncompativelComSuspensao: boolean;
        inExigeGrupoDesoneracao: boolean;
    };
    /**
     * Tratamento tributário pelo id, sem vigência. Texto vazio e nulo das expressões são
     * preservados como estão no conjunto de dados.
     * @throws {ErroDominio} TratamentoTributarioNaoEncontradoException
     */
    buscarTratamentoTributario(id: any): any;
    existeCst: (cst: any, idTributo: any, data: any) => boolean;
    /**
     * Valida o CST para o tributo na data.
     * @throws {ErroDominio} SituacaoTributariaNaoEncontradaException
     */
    validarCst(cst: any, idTributo: any, data: any): void;
    /**
     * Situação tributária pelo código e tributo. Código e tributo nulos são tratados como texto
     * vazio e zero, e a primeira linha elegível na ordem das tabelas é a escolhida.
     * @returns {Readonly<Record<string, any>> | null} nulo se nenhuma situação se aplica
     */
    consultarSituacaoTributariaPorCodigo(cst: any, idTributo: any, data: any): Readonly<Record<string, any>> | null;
    /**
     * Id do primeiro tributo vinculado à situação tributária na data.
     * @throws {ErroDominio} TributoSituacaoTributariaNaoEncontradoException
     */
    buscarTributoDaSituacao(idSituacao: any, data: any): any;
    /**
     * Texto curto da fundamentação legal e memória de cálculo da classificação. A vigência da
     * fundamentação legal ligada não é testada.
     * @returns {{ textoCurto: string, memoriaCalculo: string | null }}
     * @throws {ErroDominio} FundamentacaoClassificacaoNaoEncontradaException
     */
    buscarFundamentacaoClassificacao(idClassificacao: any, data: any): {
        textoCurto: string;
        memoriaCalculo: string | null;
    };
    /**
     * Tipo de documento fiscal pelo código do modelo (tpDoc). Sem código devolve nulo.
     * @param {number | null} tipoDoDocumento
     * @returns {Readonly<Record<string, any>> | null}
     * @throws {ErroDominio} TipoDfeNaoEncontradoException, SiglaDFeNaoEncontradaException ou
     *   ErroFaltaImplementacaoException (NFe ABI e DERE)
     */
    buscarTipoDfePorTipo(tipoDoDocumento: number | null, data: any): Readonly<Record<string, any>> | null;
    /** Vínculos vigentes entre a classificação e tipos de documento fiscal, sem ordem definida. */
    buscarVinculosComTipoDfe(idClassificacao: any, data: any): any[];
    /**
     * Versão mais recente da base de dados (maior id).
     * @throws {ErroDominio} IllegalStateException se a tabela está vazia
     */
    buscarUltimaVersaoDaBase(): Readonly<Record<string, any>>;
};
