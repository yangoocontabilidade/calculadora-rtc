import { ErroDominio } from '../erros/erro-dominio.js';

/*
 * Erros lançados pelas consultas. Cada fábrica devolve um ErroDominio com o nome da exceção do
 * sistema oficial e o texto exato da mensagem. A formatação dos argumentos segue `%s` e `%d` do
 * Java: ausente vira o texto "null".
 */

const texto = (valor) => (valor === null || valor === undefined ? 'null' : String(valor));

const criar = (excecao, mensagem) => new ErroDominio({ excecao, mensagem });

export const aliquotaReferenciaNaoEncontrada = (idTributo, data) =>
  criar(
    'AliquotaReferenciaNaoEncontradaException',
    data === undefined
      ? 'Alíquota de referência não encontrada'
      : `Alíquota de referência não encontrada para o tributo com id ${texto(idTributo)} e data ${texto(data)}`,
  );

export const aliquotaNaoEncontrada = (idTributo, codigoUf, municipio, data) =>
  criar(
    'AliquotaNaoEncontradaException',
    `Alíquota de referencia ou padrão não encontrada para o tributo com id ${texto(idTributo)}, UF ${texto(codigoUf)}, município ${texto(municipio)} e data ${texto(data)}`,
  );

const MENSAGENS_ALIQUOTA_NEGATIVA = Object.freeze({
  referencia: 'Alíquota de referência não pode ter valor negativo',
  padrao: 'Alíquota padrão não pode ter valor negativo',
  aplicavel: 'Alíquota aplicável resultante não pode ter valor negativo',
});

export const aliquotaNegativa = (tipo) =>
  criar('AliquotaNegativaException', MENSAGENS_ALIQUOTA_NEGATIVA[tipo] ?? 'Alíquota não pode ter valor negativo');

export const formaAplicacaoNaoDefinida = () =>
  criar('FormaAplicacaoNaoDefinidaException', 'Forma de aplicação da alíquota própria não definida');

export const formaAplicacaoNaoTratada = () =>
  criar('FormaAplicacaoNaoTratadaException', 'Forma de aplicação da alíquota própria não tratada');

export const aliquotaPadraoNaoEncontrada = () =>
  criar('AliquotaPadraoNaoEncontradaException', 'Alíquota padrão não encontrada');

export const percentualReducaoNaoEncontrado = (idClassificacao, data) =>
  criar(
    'PercentualReducaoNaoEncontradoException',
    `Percentual de redução não encontrado para classificação tributária com id ${texto(idClassificacao)} e data ${texto(data)}`,
  );

export const classificacaoNaoEncontradaPorCodigo = (codigo, tipoDeTributo, data) =>
  criar(
    'ClassificacaoTributariaNaoEncontradaException',
    `Classificação tributária não encontrada para código ${texto(codigo)} e data ${texto(data)} (${texto(tipoDeTributo)})`,
  );

export const classificacaoNaoEncontradaPorId = (id) =>
  criar('ClassificacaoTributariaNaoEncontradaException', `Classificação tributária não encontrada para id ${texto(id)}`);

export const tratamentoClassificacaoNaoEncontrado = (idClassificacao, data) =>
  criar(
    'TratamentoClassificacaoNaoEncontradoException',
    `Tratamento tributário não encontrado para classificação tributária com id ${texto(idClassificacao)} e data ${texto(data)}`,
  );

export const tratamentoTributarioNaoEncontrado = (id) =>
  criar('TratamentoTributarioNaoEncontradoException', `Tratamento tributário com id ${texto(id)} não encontrado`);

export const situacaoTributariaNaoEncontrada = (codigo, tipoDeTributo, data) =>
  criar(
    'SituacaoTributariaNaoEncontradaException',
    `Situação tributária (CST) não encontrada para código ${texto(codigo)} e data ${texto(data)} (${texto(tipoDeTributo)})`,
  );

export const fundamentacaoClassificacaoNaoEncontrada = (idClassificacao, data) =>
  criar(
    'FundamentacaoClassificacaoNaoEncontradaException',
    `Fundamentação legal não encontrada para classificação tributária de id ${texto(idClassificacao)} e data ${texto(data)}`,
  );

export const tipoDfeNaoEncontrado = (tipoDoDocumento, data) =>
  criar(
    'TipoDfeNaoEncontradoException',
    `Tipo de documento fiscal (tpDoc) de código ${texto(tipoDoDocumento)} não encontrado ou fora de vigência na data ${texto(data)}`,
  );

export const siglaDfeInvalida = (sigla) =>
  criar('SiglaDFeNaoEncontradaException', `Sigla DFe inválida: ${texto(sigla)}`);

export const tipoDfeSemTratamento = (tipoDoDocumento, sigla) =>
  criar(
    'ErroFaltaImplementacaoException',
    `Tipo de documento fiscal (tpDoc) de código ${texto(tipoDoDocumento)} (${sigla}) não possui tratamento implementado na Calculadora`,
  );

export const ufNaoEncontrada = (sigla) =>
  criar('UfNaoEncontradaException', `UF de sigla ${texto(sigla)} não encontrada`);

export const municipioNaoEncontrado = (codigo) =>
  criar('MunicipioNaoEncontradoException', `Município de código ${texto(codigo)} não encontrado`);

export const municipioNaoPertencente = (codigo, siglaUf) =>
  criar(
    'MunicipioNaoPertencenteException',
    `Município de código ${texto(codigo)} não pertence à UF de sigla ${texto(siglaUf)}`,
  );

/**
 * O texto original da mensagem tem `s%` no lugar de `%s`. Ao formatá-lo, o Java interpreta `% n`
 * como um separador de linha com a opção de espaço, o que é inválido, e a construção da exceção
 * falha com IllegalFormatFlagsException antes de a exceção de negócio existir.
 */
export const tributoDaSituacaoNaoEncontrado = () => criar('IllegalFormatFlagsException', "Flags = ' '");

export const erroGenericoDeValidacao = (mensagem) => criar('ErroGenericoValidacaoException', mensagem);

export const consultaComMultiplosValores = () =>
  erroGenericoDeValidacao('Consulta retornou múltiplos valores quando apenas um era esperado.');

export const ncmCompletoNaoInformado = () => criar('NcmCompletoNaoInformadoException', 'NCM completo não informado');

export const nbsCompletoNaoInformado = () => criar('NbsCompletoNaoInformadoException', 'NBS completo não informado');

export const ncmNaoVinculada = (ncm, codigoClassificacao, tributos) =>
  criar(
    'NcmNaoVinculadaException',
    `NCM de código ${texto(ncm)} não vinculada à Classificação Tributária de código ${texto(codigoClassificacao)} (${texto(tributos)})`,
  );

export const nbsNaoVinculada = (nbs, codigoClassificacao, tributos) =>
  criar(
    'NbsNaoVinculadaException',
    `NBS de código ${texto(nbs)} não vinculada à Classificação Tributária de código ${texto(codigoClassificacao)} (${texto(tributos)})`,
  );

export const redutorNaoEncontrado = () => criar('RuntimeException', 'Redutor de compra governamental não encontrada.');

export const transferenciaCbsNaoEncontrada = () =>
  criar('RuntimeException', 'Percentual de transferência de CBS para ente federativo não encontrada.');

export const versaoDaBaseNaoEncontrada = () =>
  criar('IllegalStateException', 'Nenhuma versão de base de dados encontrada');

/**
 * Resultado único esperado e mais de uma linha elegível: o Spring Data lança esta exceção, que
 * propaga sem tratamento, salvo nas consultas de alíquota ad valorem.
 */
export const resultadoNaoUnico = (quantidade) =>
  criar(
    'IncorrectResultSizeDataAccessException',
    `Query did not return a unique result: ${quantidade} results were returned`,
  );
