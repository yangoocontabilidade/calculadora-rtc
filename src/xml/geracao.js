import { Decimal, formatarAliquota, lerJsonDecimal } from '../numerico/index.js';
import { resultadoParaJson } from '../contrato/serializacao.js';
import { ErroLeituraEntrada, ErroParametroInvalido, criarErro } from '../erros/index.js';
import { GRUPOS } from '../contrato/esquema-roc.js';
import { codigoDaOperacaoGovernamental, codigoDoEnte } from '../operacao/entes-governamentais.js';
import { DOCUMENTOS, TIPOS_DE_DOCUMENTO } from './esquema-xml.js';

/*
 * Geração do grupo de tributação em XML a partir do resultado do cálculo (ROC) no formato JSON da
 * resposta. Os números são lidos como decimais e cada valor sai com a forma textual do
 * `BigDecimal`, como no original, que não reformata os números do ROC.
 */

/** Recuo dos exemplos de saída do repositório oficial, gerados pelo próprio sistema. */
const RECUO_PADRAO = '  ';
const ausente = (valor) => valor === null || valor === undefined;
/** ROC inválido é erro de entrada (400); na calculadora oficial esses casos respondem erro interno. */
const erroDeEntrada = (mensagem) => criarErro('CampoInvalidoException', { mensagem });

function decimal(valor, caminho) {
  if (valor instanceof Decimal) return valor;
  try {
    return Decimal.de(valor);
  } catch {
    throw new ErroLeituraEntrada(`Valor decimal inválido em ${caminho}: ${valor}`);
  }
}

function inteiro(valor, caminho) {
  const numero = valor instanceof Decimal ? Number(valor.paraInteiro()) : Number(valor);
  if (!Number.isInteger(numero)) throw new ErroLeituraEntrada(`Valor inteiro inválido em ${caminho}: ${valor}`);
  return numero;
}

const LEITORES = {
  moeda: decimal,
  aliquota: decimal,
  quantidade: decimal,
  inteiro,
  booleano: (valor) => valor === true || valor === 'true',
};

/** ROC com os tipos do modelo do original; campos fora do modelo são ignorados, como na leitura do JSON. */
function lerGrupo(nomeDoGrupo, bruto, caminho) {
  if (bruto === null || typeof bruto !== 'object' || Array.isArray(bruto)) {
    throw new ErroLeituraEntrada(`Grupo ${caminho} deve ser um objeto`);
  }
  const lido = {};
  for (const [nome, forma] of GRUPOS[nomeDoGrupo]) {
    const valor = bruto[nome];
    if (ausente(valor)) continue;
    const caminhoDoCampo = `${caminho}.${nome}`;
    if (typeof forma === 'string') {
      lido[nome] = (LEITORES[forma] ?? ((v) => String(v)))(valor, caminhoDoCampo);
    } else if (forma.grupo) {
      lido[nome] = lerGrupo(forma.grupo, valor, caminhoDoCampo);
    } else {
      if (!Array.isArray(valor)) throw new ErroLeituraEntrada(`Campo ${caminhoDoCampo} deve ser uma lista`);
      lido[nome] = valor.map((elemento, indice) => (ausente(elemento) ? null : lerGrupo(forma.lista, elemento, `${caminhoDoCampo}[${indice}]`)));
    }
  }
  return lido;
}

function lerRoc(roc) {
  const lido = lerGrupo('ROC', roc, '$');
  const compra = lido.oper?.gCompraGov;
  if (compra) {
    codigoDoEnte(compra.tpEnteGov ?? null);
    codigoDaOperacaoGovernamental(compra.tpOperGov ?? null);
  }
  return lido;
}

const textoDoValor = (valor) => (valor instanceof Decimal ? valor.paraTexto() : String(valor));

/** Árvore de elementos: grupo ausente no ROC não gera elemento; valor ausente também não. */
function montarElementos(tipo, origem) {
  const elementos = [];
  for (const { nome, tipo: subtipo } of tipo) {
    const valor = origem[nome];
    if (ausente(valor)) continue;
    elementos.push(subtipo ? { nome, filhos: montarElementos(subtipo, valor) } : { nome, texto: textoDoValor(valor) });
  }
  return elementos;
}

function compraGovernamental(documento, roc) {
  const compra = roc.oper?.gCompraGov;
  if (documento.compraGovernamental === null || ausente(compra)) return null;
  const valores = {
    tpEnteGov: ausente(compra.tpEnteGov) ? null : String(compra.tpEnteGov),
    pRedutor: ausente(compra.pRedutor) ? null : formatarAliquota(compra.pRedutor),
    tpOperGov: ausente(compra.tpOperGov) ? null : String(compra.tpOperGov),
  };
  const filhos = documento.compraGovernamental.filter((nome) => !ausente(valores[nome])).map((nome) => ({ nome, texto: valores[nome] }));
  return { nome: 'ide', filhos: [{ nome: 'gCompraGov', filhos }] };
}

function exigirTotal(roc) {
  if (ausente(roc.total?.tribCalc)) throw erroDeEntrada('Total do ROC não informado');
}

const numeroDoObjeto = (objeto) => String(objeto.nObj);

/** Itens e totais conforme o documento, com as verificações de quantidade do original. */
function corpoDoDocumento(documento, roc) {
  const objetos = roc.objetos ?? [];
  const { itens } = documento;
  if (objetos.some((objeto) => ausente(objeto) || ausente(objeto.tribCalc))) throw erroDeEntrada('Objeto do ROC sem o grupo tribCalc');
  if (itens.forma === 'varios' || itens.forma === 'nf3e') {
    const mensagem = itens.forma === 'nf3e' ? 'ROC deve conter ao menos um item' : 'ROC deve conter ao menos um objeto';
    if (objetos.length === 0) throw erroDeEntrada(mensagem);
    exigirTotal(roc);
  } else {
    if (objetos.length !== 1) throw erroDeEntrada('ROC deve conter um item');
    if (itens.forma === 'viagem') exigirTotal(roc);
  }
  const total = documento.total && { nome: 'total', filhos: montarElementos(documento.total, roc.total.tribCalc) };

  if (itens.forma === 'varios') {
    const det = objetos.map((objeto) => ({
      nome: 'det',
      atributos: [[itens.atributo, numeroDoObjeto(objeto)]],
      filhos: [{ nome: 'imposto', filhos: montarElementos(itens.imposto, objeto.tribCalc) }],
    }));
    return [...det, total];
  }
  if (itens.forma === 'nf3e') {
    const det = objetos.map((objeto) => ({
      nome: 'det',
      atributos: [['nItem', numeroDoObjeto(objeto)]],
      filhos: [{ nome: 'detItem', filhos: [{ nome: 'imposto', filhos: [grupoIbsCbs(itens.tributacao, objeto.tribCalc.IBSCBS)] }] }],
    }));
    return [{ nome: 'NFdet', filhos: det }, total];
  }
  const [objeto] = objetos;
  const imp = { nome: 'imp', filhos: [grupoIbsCbs(itens.tributacao, objeto.tribCalc.IBSCBS)] };
  if (itens.forma === 'viagem') {
    return [{ nome: 'detBPeTM', filhos: [{ nome: 'det', atributos: [['nViagem', numeroDoObjeto(objeto)]], filhos: [imp] }] }, total];
  }
  return [imp];
}

function grupoIbsCbs(tributacao, origem) {
  if (ausente(origem)) throw erroDeEntrada('Objeto do ROC sem o grupo IBSCBS');
  return { nome: 'IBSCBS', filhos: montarElementos(tributacao, origem) };
}

const escaparTexto = (texto) => texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escaparAtributo = (texto) => escaparTexto(texto).replace(/"/g, '&quot;');

function escrever(elemento, nivel, recuo, linhas) {
  const margem = recuo.repeat(nivel);
  const atributos = (elemento.atributos ?? []).map(([nome, valor]) => ` ${nome}="${escaparAtributo(valor)}"`).join('');
  if (elemento.texto !== undefined) {
    linhas.push(`${margem}<${elemento.nome}${atributos}>${escaparTexto(elemento.texto)}</${elemento.nome}>`);
    return;
  }
  if (elemento.filhos.length === 0) {
    linhas.push(`${margem}<${elemento.nome}${atributos}/>`);
    return;
  }
  linhas.push(`${margem}<${elemento.nome}${atributos}>`);
  for (const filho of elemento.filhos) escrever(filho, nivel + 1, recuo, linhas);
  linhas.push(`${margem}</${elemento.nome}>`);
}

/**
 * Documento do mnemônico informado (`nfe`, `nfce`, `cte`, `cte-simplificado`, `bpe`, `bpe-tm`,
 * `nf3e`), sem diferença entre maiúsculas e minúsculas.
 * @throws {ErroParametroInvalido} mnemônico desconhecido
 * @throws {import('../erros/index.js').ErroDominio} NFS-e, que o original valida mas não gera (CampoInvalidoException)
 */
function documentoDoTipo(tipo) {
  const conhecido = TIPOS_DE_DOCUMENTO.find(({ mnemonico }) => typeof tipo === 'string' && mnemonico === tipo.toLowerCase());
  if (conhecido === undefined) throw new ErroParametroInvalido('tipo', tipo);
  if (!conhecido.geracao) throw erroDeEntrada(`Tipo de documento não suportado: ${conhecido.mnemonico.toUpperCase()}`);
  return DOCUMENTOS[conhecido.mnemonico];
}

/**
 * Gera o grupo de tributação do documento em XML a partir do ROC.
 *
 * @param {object} roc ROC como trafega em JSON (resposta do cálculo já lida); para o resultado interno
 *   do motor, use {@link gerarXmlDoResultado}
 * @param {string} tipo mnemônico do documento
 * @param {{ recuo?: string }} [opcoes] texto de cada nível de recuo; o padrão é o dos exemplos do original
 * @returns {string}
 * @throws {ErroLeituraEntrada} ROC com valor ilegível
 * @throws {import('../erros/index.js').ErroDominio} quantidade de objetos ou total incompatível com o documento (CampoInvalidoException)
 */
export function gerarXml(roc, tipo, { recuo = RECUO_PADRAO } = {}) {
  const documento = documentoDoTipo(tipo);
  const lido = lerRoc(roc);
  const filhos = [compraGovernamental(documento, lido), ...corpoDoDocumento(documento, lido)].filter(Boolean);
  const linhas = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'];
  escrever({ nome: documento.raiz, atributos: [['xmlns', documento.namespace]], filhos }, 0, recuo, linhas);
  return linhas.join('\n');
}

/** Documentos que podem ser gerados, como a listagem do original. */
export const listarDocumentosDeGeracao = () =>
  TIPOS_DE_DOCUMENTO.filter(({ geracao }) => geracao).map(({ nome, mnemonico, versaoNotaTecnica }) => ({ nome, mnemonico, versaoNotaTecnica }));

/** Documentos que podem ser validados, como a listagem do original. */
export const listarDocumentosDeValidacao = () =>
  TIPOS_DE_DOCUMENTO.map(({ nome, mnemonico, versaoNotaTecnica }) => ({ nome, mnemonico, versaoNotaTecnica }));

/**
 * Gera o XML a partir do resultado de `calcularTributos`, passando antes pelo JSON da resposta,
 * como no original, em que o XML é gerado do ROC devolvido pelo cálculo e não dos valores
 * internos (que têm escala 8).
 *
 * @param {object} resultado
 * @param {string} tipo mnemônico do documento
 * @param {{ recuo?: string }} [opcoes]
 */
export function gerarXmlDoResultado(resultado, tipo, opcoes) {
  return gerarXml(lerJsonDecimal(resultadoParaJson(resultado)), tipo, opcoes);
}
