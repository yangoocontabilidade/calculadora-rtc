import { criarErro, ErroDominio } from '../erros/index.js';

const TRIBUTOS_CBS_IBS = 'CBS e IBS';
const TAMANHO_NCM_COMPLETO = 8;
const TAMANHO_NBS_COMPLETO = 9;

/** Classificações que seguem a nomenclatura natural do documento, com ou sem anexo. */
const CLASSIFICACOES_DE_EXCECAO = new Set(['200038']);

/** Documentos em que a nomenclatura é sempre rígida, qualquer que seja o modo. */
const TRIO_RIGIDO = new Set(['NFE', 'NFCE', 'NFSE']);

const SIGLAS = Object.freeze({
  NFEABI: 'NFe ABI', NFE: 'NFe', NFCE: 'NFCe', CTE: 'CTe', CTEOS: 'CTe OS', CTESIMPLIFICADO: 'CT-e Simplificado',
  BPE: 'BPe', BPETA: 'BPe TA', BPETM: 'BPe TM', NF3E: 'NF3e', NFSE: 'NFSe', NFSEVIA: 'NFSe Via', NFCOM: 'NFCom',
  DERE: 'DERE', DIR: 'DIR', DUIMP: 'Duimp', NFAG: 'NFAg', NFGAS: 'NFGas',
});

export const MODOS_DE_NOMENCLATURA = Object.freeze({ PERMISSIVO: 'PERMISSIVO', RIGIDO: 'RIGIDO' });

const preenchido = (texto) => typeof texto === 'string' && texto.trim() !== '';
const comprimento = (texto) => (typeof texto === 'string' ? texto.length : 0);

/** Maiúsculas, sem espaço, hífen nem sublinhado. */
export function normalizarSigla(sigla) {
  return sigla == null ? '' : sigla.toUpperCase().replace(/[\s\-_]/g, '');
}

/**
 * Chave do documento no enumerado de siglas.
 * @throws {ErroDominio} SiglaDFeNaoEncontradaException
 */
export function chaveDaSigla(sigla) {
  const chave = normalizarSigla(sigla);
  if (!Object.hasOwn(SIGLAS, chave)) {
    throw new ErroDominio({ excecao: 'SiglaDFeNaoEncontradaException', mensagem: `Sigla DFe inválida: ${sigla}` });
  }
  return chave;
}

/** O documento admite Imposto Seletivo (NF-e e NFC-e). */
export const admiteImpostoSeletivo = (sigla) => ['NFE', 'NFCE'].includes(normalizarSigla(sigla));

/**
 * Exige vínculo vigente entre a classificação e o tipo de documento. Sem documento, nada se exige.
 * @throws {ErroDominio} ClassificacaoTributariaNaoVinculadaTipoDfeException
 */
export function validarVinculoTipoDfe(dados, tipoDfe, classificacao, data) {
  if (tipoDfe === null || tipoDfe === undefined) return;
  const vinculado = dados.buscarVinculosComTipoDfe(classificacao.id, data).some((v) => v.tipoDfeId === tipoDfe.id);
  if (!vinculado) {
    throw criarErro('ClassificacaoTributariaNaoVinculadaTipoDfeException', {
      cClassTrib: classificacao.codigo,
      tpDoc: tipoDfe.tipo,
      tributos: TRIBUTOS_CBS_IBS,
    });
  }
}

/**
 * Cada sigla corresponde a um único tipo de documento nos dados, por isso a correspondência de
 * siglas normalizadas equivale à igualdade do identificador do tipo.
 */
function documentoCompativel(dados, tipoDfe, idClassificacao, data) {
  return dados.buscarVinculosComTipoDfe(idClassificacao, data).some((v) => v.tipoDfeId === tipoDfe.id);
}

function nomenclaturaDeExcecao(chave) {
  if (chave === 'NFE' || chave === 'NFCE') return 'EXCECAO_NCM';
  if (chave === 'NFSE') return 'EXCECAO_NBS';
  return 'SEM';
}

/** Nomenclatura pela chave da sigla do DF-e e pelos anexos de NCM e NBS da classificação. */
export function nomenclaturaPorAnexos(chave, cClassTrib, temNcm, temNbs) {
  if (CLASSIFICACOES_DE_EXCECAO.has(cClassTrib)) return nomenclaturaDeExcecao(chave);
  if (chave === 'NFE' || chave === 'NFCE') return temNcm ? 'NCM' : 'SEM';
  if (chave === 'NFSE') {
    if (temNcm && temNbs) return 'MISTO';
    if (temNcm) return 'NCM';
    if (temNbs) return 'NBS';
  }
  return 'SEM';
}

/**
 * Nomenclatura exigida pela classificação no documento: SEM, NCM, NBS, MISTO, EXCECAO_NCM ou EXCECAO_NBS.
 * @throws {ErroDominio} ClassificacaoTributariaNaoEncontradaException
 */
export function determinarNomenclatura(dados, tipoDfe, cClassTrib, data) {
  const classificacao = dados.buscarClassificacaoTributariaCbsIbs(cClassTrib, data);
  const chave = chaveDaSigla(tipoDfe.sigla);
  if (!documentoCompativel(dados, tipoDfe, classificacao.id, data)) return 'SEM';
  return nomenclaturaPorAnexos(
    chave,
    cClassTrib,
    dados.classificacaoTemNcmAplicavel(classificacao.id, data),
    dados.classificacaoTemNbsAplicavel(classificacao.id, data),
  );
}

/** Critica o código completo contra o anexo, que só existe se a classificação tem vínculo vigente. */
function criticarContraAnexo(dados, tipo, codigo, classificacao, data) {
  if (tipo === 'NCM') dados.validarNcmAplicavel(codigo, classificacao.id, classificacao.codigo, data, TRIBUTOS_CBS_IBS);
  else dados.validarNbsAplicavel(codigo, classificacao.id, classificacao.codigo, data, TRIBUTOS_CBS_IBS);
}

function exigirCompleto(dados, tipo, codigo, classificacao, data) {
  const completo = tipo === 'NCM' ? TAMANHO_NCM_COMPLETO : TAMANHO_NBS_COMPLETO;
  if (comprimento(codigo) !== completo) {
    throw criarErro(tipo === 'NCM' ? 'NcmCompletoNaoInformadoException' : 'NbsCompletoNaoInformadoException');
  }
  criticarContraAnexo(dados, tipo, codigo, classificacao, data);
}

function incompativel(nomenclatura, classificacao, chave) {
  return criarErro('NomenclaturaIncompativelTipoDfeException', {
    nomenclatura,
    cClassTrib: classificacao.codigo,
    siglaDfe: SIGLAS[chave],
  });
}

function exigirUnica(contexto, tipo) {
  const { dados, classificacao, ncm, nbs, data, chave } = contexto;
  const outro = tipo === 'NCM' ? nbs : ncm;
  if (preenchido(outro)) throw incompativel(tipo === 'NCM' ? 'NBS' : 'NCM', classificacao, chave);
  exigirCompleto(dados, tipo, tipo === 'NCM' ? ncm : nbs, classificacao, data);
}

function exigirNcmOuNbs({ dados, classificacao, ncm, nbs, data, chave }) {
  if (preenchido(ncm)) return exigirCompleto(dados, 'NCM', ncm, classificacao, data);
  if (preenchido(nbs)) return exigirCompleto(dados, 'NBS', nbs, classificacao, data);
  throw criarErro('NomenclaturaObrigatoriaNaoInformadaException', { cClassTrib: classificacao.codigo, siglaDfe: SIGLAS[chave] });
}

function validarSemExigencia({ dados, classificacao, ncm, nbs, data, chave, modo }) {
  const ncmInformado = preenchido(ncm);
  const nbsInformado = preenchido(nbs);
  if (!ncmInformado && !nbsInformado) return;
  if (TRIO_RIGIDO.has(chave)) {
    if (chave === 'NFSE' && ncmInformado) throw incompativel('NCM', classificacao, chave);
    if (chave !== 'NFSE' && nbsInformado) throw incompativel('NBS', classificacao, chave);
    return;
  }
  if (modo === MODOS_DE_NOMENCLATURA.RIGIDO) {
    throw criarErro('NomenclaturaNaoPermitidaTipoDfeException', { cClassTrib: classificacao.codigo, siglaDfe: SIGLAS[chave] });
  }
  if (ncmInformado) dados.validarNcmAplicavel(ncm, classificacao.id, classificacao.codigo, data, TRIBUTOS_CBS_IBS);
  else dados.validarNbsAplicavel(nbs, classificacao.id, classificacao.codigo, data, TRIBUTOS_CBS_IBS);
}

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
export function validarNomenclaturaDoDocumento({ dados, tipoDfe, classificacao, ncm, nbs, data, modo = MODOS_DE_NOMENCLATURA.PERMISSIVO }) {
  const chave = chaveDaSigla(tipoDfe.sigla);
  const contexto = { dados, classificacao, ncm, nbs, data, chave, modo };
  switch (determinarNomenclatura(dados, tipoDfe, classificacao.codigo, data)) {
    case 'NCM':
    case 'EXCECAO_NCM':
      return exigirUnica(contexto, 'NCM');
    case 'NBS':
    case 'EXCECAO_NBS':
      return exigirUnica(contexto, 'NBS');
    case 'MISTO':
      return exigirNcmOuNbs(contexto);
    default:
      return validarSemExigencia(contexto);
  }
}
