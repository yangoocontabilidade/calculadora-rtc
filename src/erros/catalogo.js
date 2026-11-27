/**
 * Catálogo de erros do motor: uma entrada por classe concreta de exceção do sistema oficial.
 *
 * A chave é o nome exato da classe. O sistema oficial resolve código, título e tipo de problema
 * por igualdade de classe, sem considerar herança; já a situação HTTP segue a hierarquia, por isso
 * cada entrada registra a superclasse da qual ela herda a situação.
 *
 * Os modelos de mensagem usam parâmetros nomeados entre chaves, como `{ncm}`. Uma entrada pode ter
 * variantes, que correspondem aos construtores alternativos da classe original.
 */

/** Estados que o modo de observabilidade atribui a um item. */
export const ESTADO_ITEM = Object.freeze({
  CALCULADO: 'CALCULADO',
  CALCULO_SIMULADO: 'CALCULO_SIMULADO',
  INCONSISTENCIA_ENTRADA: 'INCONSISTENCIA_ENTRADA',
  FALHA_TECNICA: 'FALHA_TECNICA',
  NAO_IMPLEMENTADO: 'NAO_IMPLEMENTADO',
});

const { INCONSISTENCIA_ENTRADA: IE, FALHA_TECNICA: FT, NAO_IMPLEMENTADO: NI } = ESTADO_ITEM;

/** Código usado no modo de observabilidade para qualquer erro sem código próprio. */
export const CODIGO_ERRO_INTERNO = 'CAL-999';

/** Tipo de problema de quem não tem entrada própria no sistema oficial. */
export const TIPO_PROBLEMA_PADRAO = Object.freeze({
  tipoProblema: 'ERRO_SISTEMA',
  titulo: 'Erro de sistema não previsto',
  caminho: 'erro-de-sistema-nao-previsto',
});

/** Tipo de problema da conversão de parâmetro de requisição, que não é erro de domínio. */
export const TIPO_PROBLEMA_PARAMETRO_INVALIDO = Object.freeze({
  tipoProblema: 'METHOD_ARGUMENT_TYPE_MISMATCH',
  titulo: 'Tipo de argumento inválido',
  caminho: 'tipo-argumento-invalido',
});

/** Situação HTTP resolvida pela hierarquia das exceções (o tratador do original casa por supertipo). */
const STATUS_POR_SUPERCLASSE = Object.freeze({
  ValidacaoException: 422,
  EntidadeNaoEncontradaException: 404,
  CampoInvalidoException: 400,
  ErroInternoSistemaException: 500,
  RuntimeException: 500,
});

/**
 * Exceções abstratas do original. Não têm entrada própria: nenhuma instância dessas classes existe,
 * e a igualdade exata de classe faz com que um tipo de problema declarado para elas nunca seja usado.
 */
export const EXCECOES_ABSTRATAS = Object.freeze([
  { nome: 'ValidacaoException', status: 422, nota: 'Base das classes de regra e de cálculo; o tratador responde 422.' },
  { nome: 'EntidadeNaoEncontradaException', status: 404, nota: 'Base das classes de entidade não encontrada; o tratador responde 404.' },
  {
    nome: 'NegocioException',
    status: null,
    nota: 'Sem tratador próprio; só tem a subclasse CampoInvalidoException. O tipo de problema ERRO_NEGOCIO nunca é resolvido, pois exige a classe exata.',
  },
  { nome: 'EstruturaInconsistenteException', status: 400, nota: 'Tratador existe, mas não há subclasse concreta.' },
]);

/** Valores das entradas que não têm código no catálogo de erros. */
const SEM_CODIGO = Object.freeze({ codigo: null, campo: null, descricao: null });

/**
 * @typedef {Object} EntradaCatalogo
 * @property {string} excecao Nome exato da classe de exceção do original.
 * @property {string} superclasse Superclasse que determina a situação HTTP.
 * @property {number} status Situação HTTP do modo normal.
 * @property {string|null} codigo Código do catálogo de erros (REG, CAL), ou nulo quando não há.
 * @property {string|null} campo Campo padrão do ponteiro no modo de observabilidade.
 * @property {string} estado Estado do item no modo de observabilidade.
 * @property {string} tipoProblema Constante do tipo de problema no original.
 * @property {string} titulo Título do tipo de problema.
 * @property {string} caminho Último segmento do identificador do tipo de problema.
 * @property {string|null} descricao Descrição publicada para o código.
 * @property {string} mensagem Modelo da mensagem, com parâmetros entre chaves.
 * @property {Readonly<Record<string, string>>} variantes Modelos alternativos, por nome da variante.
 * @property {boolean} alcancavel Falso quando a exceção nunca é lançada no original.
 * @property {string|null} nota Observação sobre o comportamento do original.
 */

/** @param {Partial<EntradaCatalogo> & { excecao: string, superclasse: string, mensagem: string }} dados */
function montarEntrada(dados) {
  const semTipoProprio = dados.tipoProblema === undefined;
  return Object.freeze({
    ...SEM_CODIGO,
    ...(semTipoProprio ? TIPO_PROBLEMA_PADRAO : {}),
    estado: FT,
    variantes: Object.freeze({}),
    alcancavel: true,
    nota: null,
    status: STATUS_POR_SUPERCLASSE[dados.superclasse],
    ...dados,
  });
}

const VALIDACAO = 'ValidacaoException';
const NAO_ENCONTRADA = 'EntidadeNaoEncontradaException';

const definicoes = [
  // Exceções de validação de entrada e de regra
  {
    excecao: 'NcmNbsSimultaneasException', superclasse: VALIDACAO, codigo: 'REG-001', estado: IE,
    tipoProblema: 'NCM_E_NBS_SIMULTANEAS', titulo: 'NCM e NBS informadas simultaneamente', caminho: 'ncm-nbs-simultaneas',
    descricao: 'Apenas uma nomenclatura (NCM ou NBS) deve ser informada por item. A presença simultânea impede a classificação.',
    mensagem: 'Não é permitido informar NCM e NBS simultaneamente para um item',
  },
  {
    excecao: 'ClassificacaoTributariaNaoVinculadaSituacaoTributariaException', superclasse: VALIDACAO, codigo: 'REG-006', campo: 'cClassTrib', estado: IE,
    tipoProblema: 'CLASSIFICACAO_TRIBUTARIA_NAO_VINCULADA_SITUACAO_TRIBUTARIA',
    titulo: 'Classificação tributária não vinculada à situação tributária',
    caminho: 'classificacao-tributaria-nao-vinculada-situacao-tributaria',
    descricao: 'A classificação tributária informada não está vinculada à situação tributária selecionada.',
    mensagem: 'Classificação tributária (cClassTrib) de código {cClassTrib} não está vinculada à situação tributária (CST) de código {cst} ({tributo})',
  },
  {
    excecao: 'TributacaoRegularNaoInformadaException', superclasse: VALIDACAO, codigo: 'REG-009', campo: 'tributacaoRegular', estado: IE,
    tipoProblema: 'GRUPO_TRIBUTACAO_REGULAR_NAO_INFORMADO', titulo: 'Grupo de tributação regular não informado', caminho: 'grupo-tributacao-regular-nao-informado',
    descricao: 'O grupo de tributação regular é obrigatório para a situação tributária selecionada e não foi informado.',
    mensagem: 'Dados da tributação regular devem ser informados para cClassTrib {cClassTrib} e CST {cst}',
  },
  {
    excecao: 'IncompatibilidadeSuspensaoException', superclasse: VALIDACAO, codigo: 'REG-010', campo: 'tributacaoRegular/cClassTrib', estado: IE,
    tipoProblema: 'INCOMPATIBILIDADE_SUSPENSAO', titulo: 'Incompatibilidade com suspensão', caminho: 'incompatibilidade-suspensao',
    descricao: 'A classificação tributária informada é incompatível com a situação de suspensão aplicada ao item.',
    mensagem: 'Classificação tributária (cClassTrib) {cClassTrib} e situação tributária (CST) {cst} incompatíveis com suspensão',
  },
  {
    excecao: 'NcmNaoVinculadaException', superclasse: VALIDACAO, codigo: 'REG-011', campo: 'ncm', estado: IE,
    tipoProblema: 'NCM_NAO_VINCULADA', titulo: 'NCM não vinculada', caminho: 'ncm-nao-vinculada',
    descricao: 'O código NCM informado não está vinculado a nenhuma classificação tributária vigente.',
    mensagem: 'NCM de código {ncm} não vinculada à Classificação Tributária de código {cClassTrib} ({tributo})',
  },
  {
    excecao: 'NbsNaoVinculadaException', superclasse: VALIDACAO, codigo: 'REG-012', campo: 'nbs', estado: IE,
    tipoProblema: 'NBS_NAO_VINCULADA', titulo: 'NBS não vinculada', caminho: 'nbs-nao-vinculada',
    descricao: 'O código NBS informado não está vinculado a nenhuma classificação tributária vigente.',
    mensagem: 'NBS de código {nbs} não vinculada à Classificação Tributária de código {cClassTrib} ({tributo})',
  },
  {
    excecao: 'ImpostoSeletivoNaoInformadoException', superclasse: VALIDACAO, codigo: 'REG-013', campo: 'impostoSeletivo', estado: IE,
    tipoProblema: 'IMPOSTO_SELETIVO_NAO_INFORMADO', titulo: 'Dados do Imposto Seletivo não informados', caminho: 'dados-imposto-seletivo-nao-informados',
    descricao: 'Os dados do Imposto Seletivo são obrigatórios para a classificação tributária selecionada e não foram informados.',
    mensagem: 'Dados do Imposto Seletivo devem ser informados para {tipoNomenclatura} {codigoNomenclatura} e data {data}',
  },
  {
    excecao: 'ImpostoSeletivoInformadoIndevidamenteException', superclasse: VALIDACAO, codigo: 'REG-014', campo: 'impostoSeletivo', estado: IE,
    tipoProblema: 'IMPOSTO_SELETIVO_INFORMADO_INDEVIDAMENTE', titulo: 'Dados do Imposto Seletivo informados indevidamente',
    caminho: 'dados-imposto-seletivo-informados-indevidamente',
    descricao: 'Os dados do Imposto Seletivo foram informados, mas a classificação tributária selecionada não prevê incidência.',
    mensagem: 'Dados do Imposto Seletivo informados indevidamente para NCM {ncm} e data {data}',
    alcancavel: false, nota: 'A única chamada no original está comentada.',
  },
  {
    excecao: 'NcmCompletoNaoInformadoException', superclasse: VALIDACAO, codigo: 'REG-015', campo: 'ncm', estado: IE,
    tipoProblema: 'NCM_COMPLETO_NAO_INFORMADO', titulo: 'NCM completo não informado', caminho: 'ncm-completo-nao-informado',
    descricao: 'O código NCM deve ser informado com todos os dígitos (completo) para a operação solicitada.',
    mensagem: 'NCM completo não informado',
  },
  {
    excecao: 'NbsCompletoNaoInformadoException', superclasse: VALIDACAO, codigo: 'REG-016', campo: 'nbs', estado: IE,
    tipoProblema: 'NBS_COMPLETO_NAO_INFORMADO', titulo: 'NBS completo não informado', caminho: 'nbs-completo-nao-informado',
    descricao: 'O código NBS deve ser informado com todos os dígitos (completo) para a operação solicitada.',
    mensagem: 'NBS completo não informado',
  },
  {
    excecao: 'MunicipioNaoPertencenteException', superclasse: VALIDACAO, codigo: 'REG-018', estado: IE,
    tipoProblema: 'MUNICIPIO_NAO_PERTENCE_UF', titulo: 'Município não pertencente à UF', caminho: 'municipio-nao-pertencente-uf',
    descricao: 'O município informado não pertence à UF indicada na operação.',
    mensagem: 'Município de código {codigoMunicipio} não pertence à UF de sigla {siglaUf}',
  },
  {
    excecao: 'TributacaoRegularInformadaIndevidamenteException', superclasse: VALIDACAO, codigo: 'REG-022', campo: 'tributacaoRegular', estado: IE,
    tipoProblema: 'GRUPO_TRIBUTACAO_REGULAR_INFORMADO_INDEVIDAMENTE', titulo: 'Grupo de tributação regular informado indevidamente',
    caminho: 'grupo-tributacao-regular-informado-indevidamente',
    descricao: 'O grupo de tributação regular foi informado, mas a situação tributária selecionada não o exige.',
    mensagem: 'Dados da tributação regular informados indevidamente para cClassTrib {cClassTrib} e CST {cst}',
    alcancavel: false, nota: 'Nenhuma chamada no original; o ponto de lançamento está comentado com outro nome de classe.',
  },
  {
    excecao: 'ErroGenericoValidacaoException', superclasse: VALIDACAO, codigo: 'REG-023', estado: IE,
    tipoProblema: 'ERRO_GENERICO_VALIDACAO', titulo: 'Erro genérico de validação', caminho: 'erro-generico-validacao',
    descricao: 'Erro de validação que não se enquadra em nenhuma categoria específica.',
    mensagem: '{mensagem}',
    nota: 'A mensagem é livre e vem do ponto de lançamento.',
  },
  {
    excecao: 'BaseCalculoNaoInformadaException', superclasse: VALIDACAO, codigo: 'REG-025', campo: 'baseCalculo', estado: IE,
    tipoProblema: 'BASE_CALCULO_NAO_INFORMADA', titulo: 'Base de cálculo não informada', caminho: 'base-calculo-nao-informada',
    descricao: 'A base de cálculo de CBS e IBS é obrigatória quando o grupo do Imposto Seletivo não é informado.',
    mensagem: 'A base de cálculo de CBS e IBS deve ser informada quando o grupo do Imposto Seletivo não é informado',
  },
  {
    excecao: 'BaseCalculoInconsistenteException', superclasse: VALIDACAO, codigo: 'REG-026', campo: 'baseCalculo', estado: IE,
    tipoProblema: 'BASE_CALCULO_INCONSISTENTE', titulo: 'Base de cálculo inconsistente', caminho: 'base-calculo-inconsistente',
    descricao: 'A base de cálculo de CBS e IBS informada difere da soma da base de cálculo do Imposto Seletivo com o Imposto Seletivo informado.',
    mensagem: 'A base de cálculo de CBS e IBS informada {baseCalculo} difere da soma da base de cálculo do Imposto Seletivo {baseCalculoImpostoSeletivo} com o Imposto Seletivo informado {impostoSeletivoInformado}',
    nota: 'Compartilha título e caminho do tipo de problema com BaseCalculoComponentesInconsistenteException.',
  },
  {
    excecao: 'BaseCalculoMenorBaseCalculoImpostoSeletivoException', superclasse: VALIDACAO, codigo: 'REG-027', campo: 'baseCalculo', estado: IE,
    tipoProblema: 'BASE_CALCULO_MENOR_BASE_CALCULO_IMPOSTO_SELETIVO', titulo: 'Base de cálculo menor que a base de cálculo do Imposto Seletivo',
    caminho: 'base-calculo-menor-base-calculo-imposto-seletivo',
    descricao: 'A base de cálculo de CBS e IBS informada é menor que a base de cálculo do Imposto Seletivo.',
    mensagem: 'A base de cálculo de CBS e IBS informada {baseCalculo} é menor que a base de cálculo do Imposto Seletivo {baseCalculoImpostoSeletivo}',
  },
  {
    excecao: 'TipoDfeNaoEncontradoException', superclasse: VALIDACAO, codigo: 'REG-028', campo: 'tpDoc', estado: IE,
    tipoProblema: 'TIPO_DOCUMENTO_FISCAL_NAO_ENCONTRADO', titulo: 'Tipo de documento fiscal não encontrado', caminho: 'tipo-documento-fiscal-nao-encontrado',
    descricao: 'O tipo de documento fiscal (tpDoc) informado na operação não existe ou está fora de vigência na data do fato gerador.',
    mensagem: 'Tipo de documento fiscal (tpDoc) de código {tpDoc} não encontrado ou fora de vigência na data {data}',
  },
  {
    excecao: 'ClassificacaoTributariaNaoVinculadaTipoDfeException', superclasse: VALIDACAO, codigo: 'REG-029', campo: 'cClassTrib', estado: IE,
    tipoProblema: 'CLASSIFICACAO_TRIBUTARIA_NAO_VINCULADA_TIPO_DOCUMENTO', titulo: 'Classificação tributária não vinculada ao tipo de documento',
    caminho: 'classificacao-tributaria-nao-vinculada-tipo-documento',
    descricao: 'A classificação tributária informada não possui vínculo vigente com o tipo de documento fiscal (tpDoc) da operação.',
    mensagem: 'Classificação Tributária de código {cClassTrib} não vinculada ao tipo de documento fiscal (tpDoc) {tpDoc} ({tributos})',
  },
  {
    excecao: 'NomenclaturaIncompativelTipoDfeException', superclasse: VALIDACAO, codigo: 'REG-030', estado: IE,
    tipoProblema: 'NOMENCLATURA_INCOMPATIVEL_TIPO_DOCUMENTO', titulo: 'Nomenclatura incompatível com o tipo de documento',
    caminho: 'nomenclatura-incompativel-tipo-documento',
    descricao: 'A nomenclatura informada (NCM ou NBS) não é aceita para a classificação tributária no tipo de documento fiscal (tpDoc) da operação.',
    mensagem: '{nomenclatura} não permitida para a Classificação Tributária de código {cClassTrib} no tipo de documento {siglaDfe}',
  },
  {
    excecao: 'NomenclaturaNaoPermitidaTipoDfeException', superclasse: VALIDACAO, codigo: 'REG-031', estado: IE,
    tipoProblema: 'NOMENCLATURA_NAO_PERMITIDA_TIPO_DOCUMENTO', titulo: 'Nomenclatura não permitida para o tipo de documento',
    caminho: 'nomenclatura-nao-permitida-tipo-documento',
    descricao: 'O tipo de documento fiscal (tpDoc) da operação não admite o preenchimento de NCM ou NBS.',
    mensagem: 'NCM/NBS não permitido para a Classificação Tributária de código {cClassTrib} no tipo de documento {siglaDfe}',
    nota: 'Só é lançada no modo RIGIDO da validação de nomenclatura, e o único ponto de chamada fixa o modo PERMISSIVO. Na prática, inalcançável.',
  },
  {
    excecao: 'ImpostoSeletivoNaoAdmitidoTipoDfeException', superclasse: VALIDACAO, codigo: 'REG-032', campo: 'impostoSeletivo', estado: IE,
    tipoProblema: 'IMPOSTO_SELETIVO_NAO_ADMITIDO_TIPO_DOCUMENTO', titulo: 'Imposto Seletivo não admitido pelo tipo de documento',
    caminho: 'imposto-seletivo-nao-admitido-tipo-documento',
    descricao: 'O NCM/NBS informado é tributado pelo Imposto Seletivo, mas o tipo de documento fiscal (tpDoc) da operação não admite Imposto Seletivo.',
    mensagem: 'O tipo de documento fiscal (tpDoc) {tpDoc} não admite Imposto Seletivo, exigido para {nomenclatura} de código {codigo}',
  },
  {
    excecao: 'NomenclaturaObrigatoriaNaoInformadaException', superclasse: VALIDACAO, codigo: 'REG-033', estado: IE,
    tipoProblema: 'NOMENCLATURA_OBRIGATORIA_NAO_INFORMADA', titulo: 'Nomenclatura obrigatória não informada', caminho: 'nomenclatura-obrigatoria-nao-informada',
    descricao: 'A classificação tributária possui anexo com NCM e NBS aplicáveis e exige o preenchimento de um deles, completo, para o tipo de documento fiscal (tpDoc) da operação.',
    mensagem: 'A Classificação Tributária de código {cClassTrib} exige NCM ou NBS completo para o tipo de documento {siglaDfe}',
  },
  {
    excecao: 'BaseCalculoComponentesInconsistenteException', superclasse: VALIDACAO, codigo: 'REG-034', campo: 'baseCalculo', estado: IE,
    tipoProblema: 'BASE_CALCULO_COMPONENTES_INCONSISTENTE', titulo: 'Base de cálculo inconsistente', caminho: 'base-calculo-inconsistente',
    descricao: 'A base de cálculo declarada no item diverge da base calculada a partir dos componentes informados',
    mensagem: 'A base de cálculo declarada ({declarada}) diverge da base calculada a partir dos componentes informados ({calculada})',
    nota: 'Compartilha título e caminho do tipo de problema com BaseCalculoInconsistenteException.',
  },
  {
    excecao: 'AliquotaImpostoSeletivoNaoInformadaException', superclasse: VALIDACAO, codigo: 'REG-035', campo: 'aliquotasNominais/impostoSeletivo', estado: IE,
    tipoProblema: 'ALIQUOTA_IMPOSTO_SELETIVO_NAO_INFORMADA', titulo: 'Alíquota do Imposto Seletivo não informada', caminho: 'aliquota-imposto-seletivo-nao-informada',
    descricao: 'A NCM/NBS possui incidência do Imposto Seletivo, mas a alíquota ainda não foi definida em lei e não foi informada pelo usuário.',
    mensagem: 'A alíquota do Imposto Seletivo deve ser informada em aliquotasNominais.impostoSeletivo para {tipoNomenclatura} {codigoNomenclatura} e data {data}, pois ainda não foi definida em lei',
  },
  {
    excecao: 'AliquotasNominaisInformadasIndevidamenteException', superclasse: VALIDACAO, codigo: 'REG-036', campo: 'aliquotasNominais', estado: IE,
    tipoProblema: 'ALIQUOTAS_NOMINAIS_INFORMADAS_INDEVIDAMENTE', titulo: 'Alíquotas nominais informadas indevidamente',
    caminho: 'aliquotas-nominais-informadas-indevidamente',
    descricao: 'As alíquotas nominais não podem ser informadas para fato gerador anterior a 01/01/2027, pois a calculadora resolve as alíquotas vigentes.',
    mensagem: 'As alíquotas nominais não podem ser informadas para operações com fato gerador anterior a 01/01/2027, pois a calculadora resolve as alíquotas vigentes',
  },
  {
    excecao: 'AliquotasNominaisNaoInformadasException', superclasse: VALIDACAO, codigo: 'REG-037', campo: 'aliquotasNominais', estado: IE,
    tipoProblema: 'ALIQUOTAS_NOMINAIS_NAO_INFORMADAS', titulo: 'Alíquotas nominais não informadas', caminho: 'aliquotas-nominais-nao-informadas',
    descricao: 'As alíquotas nominais (cbs, ibsEstadual e ibsMunicipal) devem ser informadas para fato gerador a partir de 01/01/2027.',
    mensagem: 'As alíquotas nominais (os três campos cbs, ibsEstadual e ibsMunicipal) devem ser informadas para operações com fato gerador a partir de 01/01/2027',
  },
  {
    excecao: 'NomenclaturaException', superclasse: VALIDACAO, codigo: 'REG-007', campo: 'ncm', estado: IE,
    tipoProblema: 'ERRO_NOMENCLATURA', titulo: 'Erro de nomenclatura', caminho: 'erro-nomenclatura',
    descricao: 'A nomenclatura informada apresenta inconsistência com as regras de classificação tributária vigentes.',
    mensagem: '{mensagem}',
    alcancavel: false, nota: 'Nunca instanciada no original. A mensagem passa por String.format sem argumentos.',
  },

  // Exceções de cálculo que herdam de ValidacaoException
  {
    excecao: 'ErroFaltaImplementacaoException', superclasse: VALIDACAO, codigo: 'CAL-007', campo: 'cClassTrib', estado: NI,
    tipoProblema: 'ERRO_FALTA_IMPLEMENTACAO', titulo: 'Classificação tributária em desenvolvimento', caminho: 'erro-falta-implementacao',
    descricao: 'A classificação tributária informada ainda não possui implementação completa no sistema.',
    mensagem: 'A classificação tributária {classificacao} ainda não possui tratamento tributário implementado na Calculadora. Essa funcionalidade está prevista no roadmap e será disponibilizada em versão futura.',
    variantes: {
      tipoDfe: 'Tipo de documento fiscal (tpDoc) de código {tpDoc} ({sigla}) não possui tratamento implementado na Calculadora',
    },
    nota: 'O segundo construtor do original aceita qualquer formato; o único uso é o da variante tipoDfe.',
  },
  {
    excecao: 'TipoAliquotaDesconhecidoException', superclasse: VALIDACAO, codigo: 'CAL-006',
    tipoProblema: 'TIPO_ALIQUOTA_DESCONHECIDO', titulo: 'Tipo de alíquota desconhecido', caminho: 'tipo-aliquota-desconhecido',
    descricao: 'O tipo de alíquota retornado pela base de dados não é reconhecido pelo sistema.',
    mensagem: 'Tipo de alíquota ({tipoAliquota}) desconhecido para cClassTrib {cClassTrib} e CST {cst}',
  },
  {
    excecao: 'AliquotaNegativaException', superclasse: VALIDACAO, codigo: 'CAL-005',
    tipoProblema: 'ALIQUOTA_NEGATIVA', titulo: 'Alíquota negativa', caminho: 'aliquota-negativa',
    descricao: 'O cálculo resultou em uma alíquota negativa, o que indica inconsistência nos parâmetros tributários.',
    mensagem: 'Alíquota não pode ter valor negativo',
    variantes: {
      referencia: 'Alíquota de referência não pode ter valor negativo',
      padrao: 'Alíquota padrão não pode ter valor negativo',
      aplicavel: 'Alíquota aplicável resultante não pode ter valor negativo',
    },
  },
  {
    excecao: 'ErroAvaliadorExpressaoAritmeticaException', superclasse: VALIDACAO, codigo: 'CAL-008',
    tipoProblema: 'ERRO_AVALIADOR_EXPRESSAO', titulo: 'Erro no avaliador de expressão aritmética', caminho: 'erro-avaliador-expressao',
    descricao: 'Ocorreu um erro ao avaliar a expressão aritmética utilizada no cálculo do tributo.',
    mensagem: 'Erro na avaliação de expressão aritmética ({erro})',
    alcancavel: false, nota: 'Nunca instanciada no original.',
  },
  {
    excecao: 'ErroXmlException', superclasse: VALIDACAO,
    tipoProblema: 'ERRO_XML', titulo: 'Erro de validação de XML', caminho: 'erro-xml',
    mensagem: 'Erro na validação do XML: {erro}',
    nota: 'Fora do escopo do cálculo (validação de XML).',
  },
  {
    excecao: 'SiglaDFeNaoEncontradaException', superclasse: VALIDACAO,
    tipoProblema: 'SIGLA_DFE_NAO_ENCONTRADA', titulo: 'Sigla DFe não reconhecida', caminho: 'sigla-dfe-nao-reconhecida',
    mensagem: 'Sigla DFe inválida: {sigla}',
  },
  {
    excecao: 'CaptchaException', superclasse: VALIDACAO, status: 400,
    tipoProblema: 'ERRO_CAPTCHA', titulo: 'Erro de Captcha', caminho: 'erro-captcha',
    mensagem: '{mensagem}',
    alcancavel: false, nota: 'Nunca lançada no original. Estende ValidacaoException, mas tem tratador próprio com situação 400.',
  },

  // Exceções de entidade não encontrada
  {
    excecao: 'NcmNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'REG-002', campo: 'ncm', estado: IE,
    tipoProblema: 'NCM_NAO_ENCONTRADO', titulo: 'NCM não encontrada', caminho: 'ncm-nao-encontrada',
    descricao: 'O código NCM informado não foi localizado na base de nomenclaturas vigente para a data do fato gerador.',
    mensagem: 'NCM de código {ncm} não encontrada para a data {data}',
  },
  {
    excecao: 'NbsNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'REG-003', campo: 'nbs', estado: IE,
    tipoProblema: 'NBS_NAO_ENCONTRADO', titulo: 'NBS não encontrada', caminho: 'nbs-nao-encontrada',
    descricao: 'O código NBS informado não foi localizado na base de nomenclaturas vigente para a data do fato gerador.',
    mensagem: 'NBS de código {nbs} não encontrada para a data {data}',
  },
  {
    excecao: 'SituacaoTributariaNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'REG-004', campo: 'cst', estado: IE,
    tipoProblema: 'SITUACAO_TRIBUTARIA_NAO_ENCONTRADA', titulo: 'Situação tributária não encontrada', caminho: 'situacao-tributaria-nao-encontrada',
    descricao: 'A situação tributária (CST) informada não existe na base de dados para o tributo e data do fato gerador.',
    mensagem: 'Situação tributária (CST) não encontrada para código {codigo} e data {data} ({tributo})',
  },
  {
    excecao: 'ClassificacaoTributariaNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'REG-005', campo: 'cClassTrib', estado: IE,
    tipoProblema: 'CLASSIFICACAO_TRIBUTARIA_NAO_ENCONTRADA', titulo: 'Classificação tributária não encontrada',
    caminho: 'classificacao-tributaria-nao-encontrada',
    descricao: 'A classificação tributária informada não foi localizada na base vigente para a data do fato gerador.',
    mensagem: 'Classificação tributária não encontrada para código {codigo} e data {data} ({tributo})',
    variantes: { porId: 'Classificação tributária não encontrada para id {id}' },
  },
  {
    excecao: 'TratamentoClassificacaoNaoEncontradoException', superclasse: NAO_ENCONTRADA, codigo: 'REG-008', campo: 'cClassTrib', estado: IE,
    tipoProblema: 'TRATAMENTO_CLASSIFICACAO_NAO_ENCONTRADO', titulo: 'Tratamento de classificação não encontrado',
    caminho: 'tratamento-classificacao-nao-encontrado',
    descricao: 'Não foi encontrado tratamento de classificação tributária para os parâmetros informados.',
    mensagem: 'Tratamento tributário não encontrado para classificação tributária com id {id} e data {data}',
  },
  {
    excecao: 'MunicipioNaoEncontradoException', superclasse: NAO_ENCONTRADA, codigo: 'REG-019', estado: IE,
    tipoProblema: 'MUNICIPIO_NAO_ENCONTRADO', titulo: 'Município não encontrado', caminho: 'municipio-nao-encontrado',
    descricao: 'O código do município informado não foi localizado na base de dados.',
    mensagem: 'Município de código {codigoMunicipio} não encontrado',
  },
  {
    excecao: 'UfNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'REG-020', estado: IE,
    tipoProblema: 'UF_NAO_ENCONTRADA', titulo: 'UF não encontrada', caminho: 'uf-nao-encontrada',
    descricao: 'A UF informada para a operação não foi encontrada na base de dados.',
    mensagem: 'UF de sigla {siglaUf} não encontrada',
  },
  {
    excecao: 'AliquotaNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'CAL-001',
    tipoProblema: 'ALIQUOTA_NAO_ENCONTRADA', titulo: 'Alíquota não encontrada', caminho: 'aliquota-nao-encontrada',
    descricao: 'Não foi possível localizar a alíquota aplicável para os parâmetros tributários informados.',
    mensagem: 'Alíquota de referencia ou padrão não encontrada para o tributo com id {idTributo}, UF {codigoUf}, município {codigoMunicipio} e data {data}',
  },
  {
    excecao: 'AliquotaPadraoNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'CAL-002',
    tipoProblema: 'ALIQUOTA_PADRAO_NAO_ENCONTRADA', titulo: 'Alíquota padrão não encontrada', caminho: 'aliquota-padrao-nao-encontrada',
    descricao: 'A alíquota padrão (de referência) não foi encontrada na base para o tributo e período informados.',
    mensagem: 'Alíquota padrão não encontrada',
  },
  {
    excecao: 'AliquotaReferenciaNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'CAL-003',
    tipoProblema: 'ALIQUOTA_REFERENCIA_NAO_ENCONTRADA', titulo: 'Alíquota de referência não encontrada', caminho: 'aliquota-referencia-nao-encontrada',
    descricao: 'A alíquota de referência necessária para o cálculo não está disponível na base de dados.',
    mensagem: 'Alíquota de referência não encontrada',
    variantes: { porTributoEData: 'Alíquota de referência não encontrada para o tributo com id {idTributo} e data {data}' },
  },
  {
    excecao: 'AliquotaAdRemNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'CAL-004',
    tipoProblema: 'ALIQUOTA_AD_REM_NAO_ENCONTRADA', titulo: 'Alíquota ad rem não encontrada', caminho: 'aliquota-ad-rem-nao-encontrada',
    descricao: 'A alíquota ad rem (valor fixo por unidade) não foi localizada para o produto e período informados.',
    mensagem: 'Alíquota ad rem não encontrada para NCM {ncm} e data {data} (idTributo: {idTributo})',
    alcancavel: false, nota: 'Nunca lançada no original.',
  },
  {
    excecao: 'TratamentoTributarioNaoEncontradoException', superclasse: NAO_ENCONTRADA, codigo: 'CAL-009',
    tipoProblema: 'TRATAMENTO_TRIBUTARIO_NAO_ENCONTRADO', titulo: 'Tratamento tributário não encontrado', caminho: 'tratamento-tributario-nao-encontrado',
    descricao: 'O tratamento tributário aplicável não foi localizado para a combinação de parâmetros informada.',
    mensagem: 'Tratamento tributário com id {id} não encontrado',
  },
  {
    excecao: 'PercentualReducaoNaoEncontradoException', superclasse: NAO_ENCONTRADA, codigo: 'CAL-010',
    tipoProblema: 'PERCENTUAL_REDUCAO_NAO_ENCONTRADO', titulo: 'Percentual de redução não encontrado', caminho: 'percentual-reducao-nao-encontrado',
    descricao: 'O percentual de redução de alíquota previsto para a classificação não foi encontrado na base.',
    mensagem: 'Percentual de redução não encontrado para classificação tributária com id {id} e data {data}',
  },
  {
    excecao: 'FundamentacaoClassificacaoNaoEncontradaException', superclasse: NAO_ENCONTRADA, codigo: 'CAL-011',
    tipoProblema: 'FUNDAMENTACAO_NAO_ENCONTRADA', titulo: 'Fundamentação não encontrada', caminho: 'fundamentacao-nao-encontrada',
    descricao: 'A fundamentação legal para a classificação tributária não foi localizada na base de dados.',
    mensagem: 'Fundamentação legal não encontrada para classificação tributária de id {id} e data {data}',
  },
  {
    excecao: 'TributoSituacaoTributariaNaoEncontradoException', superclasse: NAO_ENCONTRADA, codigo: 'CAL-012',
    tipoProblema: 'TRIBUTO_SITUACAO_TRIBUTARIA_NAO_ENCONTRADO', titulo: 'Tributo/situação tributária não encontrado',
    caminho: 'tributo-situacao-tributaria-nao-encontrado',
    descricao: 'A combinação de tributo e situação tributária informada não foi localizada na base.',
    mensagem: 'Tributo com id {idTributo} não encontrado para situação tributária com id {idSituacaoTributaria} e data {data}',
    falhaNaMontagem: { excecao: 'IllegalFormatFlagsException', mensagem: "Flags = ' '" },
    nota: 'O texto original contém "s%" no lugar do primeiro "%s". A formatação lê "% n" como quebra de linha com a opção de espaço, que é inválida, e falha antes de a exceção existir; o cliente recebe erro interno. A mensagem acima é a pretendida, que nunca chega a ser exibida.',
  },
  {
    excecao: 'IndicadorOperacaoNaoEncontradoException', superclasse: NAO_ENCONTRADA,
    mensagem: "Indicador de operação '{indicadorOperacao}' não encontrado para a data {data}",
    nota: 'Sem tipo de problema próprio no original; fora do escopo do cálculo (NFS-e).',
  },

  // Campo inválido e erros internos
  {
    excecao: 'CampoInvalidoException', superclasse: 'CampoInvalidoException', codigo: 'REG-024', estado: IE,
    tipoProblema: 'CAMPO_INVALIDO', titulo: 'Campo inválido', caminho: 'campo-invalido',
    descricao: 'O valor informado para o campo não é válido conforme as regras de negócio.',
    mensagem: '{mensagem}',
  },
  {
    excecao: 'DataFatoGeradorNaoInformadaException', superclasse: 'CampoInvalidoException', codigo: 'REG-021', estado: IE,
    tipoProblema: 'DATA_FATO_GERADOR_NAO_INFORMADA', titulo: 'Data do fato gerador não informada', caminho: 'fato-gerador-nao-informada',
    descricao: 'A data do fato gerador é obrigatória e não foi informada na requisição.',
    mensagem: 'A data do fato gerador não foi informada.',
  },
  {
    excecao: 'ErroInternoSistemaException', superclasse: 'ErroInternoSistemaException', codigo: CODIGO_ERRO_INTERNO,
    tipoProblema: 'ERRO_INTERNO_SISTEMA', titulo: 'Erro interno do sistema', caminho: 'erro-interno-de-sistema',
    descricao: 'Erro interno inesperado durante o processamento do cálculo. Contate o suporte se o problema persistir.',
    mensagem: '{mensagem}',
    alcancavel: false, nota: 'Nunca instanciada diretamente no original; só as subclasses são lançadas, e elas não têm entrada própria de código.',
  },
  {
    excecao: 'FormaAplicacaoNaoDefinidaException', superclasse: 'ErroInternoSistemaException',
    tipoProblema: 'FORMA_APLICACAO_NAO_DEFINIDA', titulo: 'Forma de Aplicação de Percentual não definida', caminho: 'forma-aplicacao-percentual-nao-definida',
    mensagem: 'Forma de aplicação da alíquota própria não definida',
  },
  {
    excecao: 'FormaAplicacaoNaoTratadaException', superclasse: 'ErroInternoSistemaException',
    mensagem: 'Forma de aplicação da alíquota própria não tratada',
    nota: 'Sem tipo de problema próprio no original: resolve para o tipo de erro de sistema.',
  },
  {
    excecao: 'PlataformaDownloadNaoEncontradaException', superclasse: 'RuntimeException', status: 404,
    tipoProblema: 'PLATAFORMA_DOWNLOAD_NAO_ENCONTRADA', titulo: 'Plataforma de download não encontrada', caminho: 'plataforma-download-nao-encontrada',
    mensagem: "Plataforma de download '{plataforma}' não encontrada. Plataformas disponíveis: {plataformasDisponiveis}",
    nota: 'Fora do escopo do cálculo (download). Tem tratador próprio com situação 404.',
  },
];

/** Entradas do catálogo, na ordem de definição. */
export const ENTRADAS = Object.freeze(definicoes.map(montarEntrada));

const indicePorExcecao = new Map(ENTRADAS.map((entrada) => [entrada.excecao, entrada]));

/**
 * Busca por igualdade exata do nome da classe, como o original. Subclasses não herdam entrada.
 * @param {string} nomeDaExcecao
 * @returns {Readonly<EntradaCatalogo>|undefined}
 */
export function buscarEntrada(nomeDaExcecao) {
  return indicePorExcecao.get(nomeDaExcecao);
}

/** @param {string} codigo Código do catálogo, como `REG-001`. */
export function buscarEntradaPorCodigo(codigo) {
  return ENTRADAS.find((entrada) => entrada.codigo === codigo);
}

/** Códigos VAL, associados ao nome simples da anotação de validação de campo. */
export const CODIGOS_VALIDACAO = Object.freeze(
  [
    ['_Desconhecido', 'VAL-000', 'Erro de validação não categorizado', 'O tipo de validação aplicado não possui uma categoria específica.'],
    ['NotNull', 'VAL-001', 'Campo obrigatório não informado', 'O campo marcado como obrigatório não foi preenchido na requisição.'],
    ['NotBlank', 'VAL-002', 'Campo obrigatório em branco', 'O campo não pode estar em branco ou conter apenas espaços.'],
    ['NotEmpty', 'VAL-003', 'Lista ou campo não pode estar vazio', 'O campo ou lista informado não pode estar vazio.'],
    ['Size', 'VAL-004', 'Tamanho fora do intervalo permitido', 'O valor informado não atende aos limites de tamanho mínimo e/ou máximo definidos.'],
    ['Min', 'VAL-005', 'Valor abaixo do mínimo permitido', 'O valor informado é inferior ao mínimo aceito para o campo.'],
    ['Max', 'VAL-006', 'Valor acima do máximo permitido', 'O valor informado é superior ao máximo aceito para o campo.'],
    ['DecimalMin', 'VAL-007', 'Valor decimal abaixo do mínimo permitido', 'O valor decimal informado é inferior ao mínimo aceito para o campo.'],
    ['DecimalMax', 'VAL-008', 'Valor decimal acima do máximo permitido', 'O valor decimal informado é superior ao máximo aceito para o campo.'],
    ['Pattern', 'VAL-009', 'Formato inválido', 'O valor informado não atende ao padrão (formato) exigido para o campo.'],
    ['Digits', 'VAL-010', 'Quantidade de dígitos inválida', 'O valor informado não possui a quantidade de dígitos inteiros e/ou decimais esperada.'],
    ['Email', 'VAL-011', 'E-mail inválido', 'O endereço de e-mail informado não é válido.'],
    ['Positive', 'VAL-012', 'Valor deve ser positivo', 'O valor informado deve ser um número positivo (maior que zero).'],
    ['PositiveOrZero', 'VAL-013', 'Valor deve ser positivo ou zero', 'O valor informado deve ser um número positivo ou zero.'],
    ['AssertTrue', 'VAL-014', 'Condição não atendida', 'A condição de validação (assert true) não foi atendida pelo valor informado.'],
    ['AssertFalse', 'VAL-015', 'Condição atendida indevidamente', 'A condição de validação (assert false) foi atendida quando não deveria.'],
  ].map(([anotacao, codigo, titulo, descricao]) => Object.freeze({ anotacao, codigo, titulo, descricao })),
);
