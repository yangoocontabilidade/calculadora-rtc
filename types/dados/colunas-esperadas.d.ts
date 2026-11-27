/**
 * Colunas que cada tabela do conjunto de dados deve ter. O carregador recusa tabela com coluna
 * a mais ou a menos, para que uma mudança de estrutura no conjunto de dados seja percebida
 * no carregamento e não como um valor ausente no meio de um cálculo.
 */
export const COLUNAS_ESPERADAS: Readonly<{
    aliquota_referencia: string[];
    aliquota_padrao: string[];
    aliquota_ad_valorem: string[];
    aliquota_ad_valorem_servico: string[];
    excecao_ad_valorem_servico: string[];
    aliquota_ad_valorem_produto: string[];
    excecao_ad_valorem_produto: string[];
    aliquota_ad_rem: string[];
    aliquota_ad_rem_produto: string[];
    excecao_ad_rem_produto: string[];
    unidade_medida: string[];
    ncm: string[];
    nbs: string[];
    percentual_reducao: string[];
    redutor_compra_governamental: string[];
    transferencia_cbs_ente_gov: string[];
    classificacao_tributaria: string[];
    situacao_tributaria: string[];
    tributo_situacao_tributaria: string[];
    tributo: string[];
    tratamento_classificacao: string[];
    tratamento_tributario: string[];
    fundamentacao_classificacao: string[];
    fundamentacao_legal: string[];
    tipo_dfe: string[];
    tipo_dfe_classificacao: string[];
    ncm_aplicavel: string[];
    excecao_ncm_aplicavel: string[];
    nbs_aplicavel: string[];
    excecao_nbs_aplicavel: string[];
    uf: string[];
    municipio: string[];
    versao_base_dado: string[];
    grupo_dfe: string[];
    grupo_ator: string[];
    ator: string[];
    ator_classificacao: string[];
}>;
