/**
 * Consultas de NCM, NBS, aplicabilidade à classificação, UF e município.
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarConsultasDeCodigos({ tabelas, indices }: import("./carregador.js").Dados): {
    /** O NCM existe e vigora na data. */
    existeNcm: (codigo: any, data: any) => boolean;
    /** A NBS existe e vigora na data. */
    existeNbs: (codigo: any, data: any) => boolean;
    /**
     * Descrição do NCM cujo código é o início do código informado, com `limite` caracteres.
     * @returns {string | null} descrição sem espaços do fim nem espaços e hifens do começo
     */
    buscarDescricaoNcm: (codigo: any, limite: any, data: any) => string | null;
    /** Descrição da NBS cujo código é o início do código informado, com `limite` caracteres. */
    buscarDescricaoNbs: (codigo: any, limite: any, data: any) => any;
    /** NCM de oito caracteres vigentes, por ordem de código. */
    listarNcmsVigentes(data: any): {
        codigo: any;
        descricao: any;
    }[];
    /** NBS de nove caracteres vigentes, por ordem de código. */
    listarNbsVigentes(data: any): any[];
    temNcmAplicavel: (ncmInformado: any, idClassificacao: any, data: any) => any;
    temExcecaoNcmAplicavel: (ncmInformado: any, idClassificacao: any, data: any) => any;
    temNcmAplicavelSemExcecao: (ncmInformado: any, idClassificacao: any, data: any) => any;
    classificacaoTemNcmAplicavel: (idClassificacao: any, data: any) => any;
    temNbsAplicavel: (nbsInformada: any, idClassificacao: any, data: any) => any;
    temExcecaoNbsAplicavel: (nbsInformada: any, idClassificacao: any, data: any) => any;
    temNbsAplicavelSemExcecao: (nbsInformada: any, idClassificacao: any, data: any) => any;
    classificacaoTemNbsAplicavel: (idClassificacao: any, data: any) => any;
    /**
     * Valida o NCM informado contra o anexo da classificação.
     * @returns {true}
     * @throws {ErroDominio} NcmCompletoNaoInformadoException ou NcmNaoVinculadaException
     */
    validarNcmAplicavel: (codigo: any, idClassificacao: any, codigoClassificacao: any, data: any, tributos: any) => boolean;
    /**
     * Valida a NBS informada contra o anexo da classificação.
     * @returns {true}
     * @throws {ErroDominio} NbsCompletoNaoInformadoException ou NbsNaoVinculadaException
     */
    validarNbsAplicavel: (codigo: any, idClassificacao: any, codigoClassificacao: any, data: any, tributos: any) => boolean;
    /** NBS de nove dígitos aplicáveis à classificação, sem exceção vigente, por ordem de código. */
    listarNbsAplicaveisPorClassificacao(idClassificacao: any, data: any): any[];
    /** Códigos das classificações vinculadas exatamente à NBS, sem exceção vigente, na ordem da tabela. */
    listarCodigosClassificacoesVinculadasPorNbs(nbsInformada: any, data: any): any[];
    /** Há vínculo de NBS com a classificação, em qualquer vigência. */
    existeVinculoNbsParaClassificacao: (idClassificacao: any) => boolean;
    /**
     * Códigos das classificações de serviço (nomenclatura que contém "NBS", sem diferença entre
     * maiúsculas e minúsculas, como o LIKE do SQLite) vigentes e sem vínculo vigente com NBS.
     */
    listarCodigosClassificacoesServicoSemVinculoNbs(data: any): any[];
    /**
     * Código da UF pela sigla, sem diferença entre maiúsculas e minúsculas.
     * @returns {number}
     * @throws {ErroDominio} UfNaoEncontradaException
     */
    buscarCodigoUf(sigla: any): number;
    /** @throws {ErroDominio} UfNaoEncontradaException */
    validarUf(sigla: any): void;
    /** Todas as UFs, na ordem da tabela. */
    listarUfs: () => readonly Readonly<Record<string, any>>[];
    /**
     * Valida o município e sua UF. Sem sigla de UF a comparação é indefinida no SQL e o
     * município existente é aceito.
     * @throws {ErroDominio} MunicipioNaoEncontradoException ou MunicipioNaoPertencenteException
     */
    validarMunicipio(codigoMunicipio: any, siglaUf: any): void;
    /** O município existe e pertence à UF da sigla informada. */
    existeMunicipio: (codigoMunicipio: any, siglaUf: any) => boolean;
    /** Municípios da UF, na ordem da tabela. */
    listarMunicipiosPorUf: (siglaUf: any) => any[];
    /**
     * Sigla da UF do município.
     * @throws {ErroDominio} MunicipioNaoEncontradoException
     */
    buscarUfPorMunicipio(codigoMunicipio: any): any;
};
