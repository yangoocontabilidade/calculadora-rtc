import { Decimal } from '../numerico/index.js';
import { COLUNAS_ESPERADAS } from './colunas-esperadas.js';
import { ErroCarregamentoDeDados } from './erro-carregamento.js';

/** Nome de campo usado no lugar da sigla de quatro letras das colunas que apontam para outra tabela. */
const ALIAS_DE_REFERENCIA = Object.freeze({
  TBTO: 'tributo',
  CLTR: 'classificacao',
  SITR: 'situacao',
  TRTR: 'tratamento',
  UNMD: 'unidadeMedida',
  ALRE: 'aliquotaReferencia',
  AADV: 'aliquotaAdValorem',
  AAVP: 'aliquotaAdValoremProduto',
  AAVS: 'aliquotaAdValoremServico',
  AARE: 'aliquotaAdRem',
  AARP: 'aliquotaAdRemProduto',
  NCMA: 'ncmAplicavel',
  NBSA: 'nbsAplicavel',
  FDLG: 'fundamentacaoLegal',
  TPDF: 'tipoDfe',
  GRDF: 'grupoDfe',
  GRAT: 'grupoAtor',
  ATOR: 'ator',
});

/** Colunas `<TABELA>_<ALIAS>_CD` que guardam o código de outra tabela. */
const ALIAS_DE_CODIGO = Object.freeze({ NCM: 'ncm', NBS: 'nbs', MUNI: 'municipio', UF: 'uf' });

const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1).toLowerCase();
const emCamelCase = (partes) =>
  partes.map((parte, indice) => (indice === 0 ? parte.toLowerCase() : capitalizar(parte))).join('');

/**
 * Deriva o nome do campo a partir do nome da coluna: remove o prefixo da tabela e usa
 * camelCase. Chaves estrangeiras e códigos de outras tabelas recebem o nome da entidade
 * referenciada (`ALPA_UF_CD` vira `uf`, `TRST_TBTO_ID` vira `tributoId`).
 *
 * @param {string} coluna
 */
export function nomeDoCampo(coluna) {
  const [, ...partes] = coluna.split('_');
  const [primeira, ultima] = [partes[0], partes.at(-1)];
  if (partes.length === 1 && primeira === 'CD') return 'codigo';
  if (partes.length === 2 && ultima === 'CD' && primeira in ALIAS_DE_CODIGO) {
    return ALIAS_DE_CODIGO[primeira];
  }
  if (partes.length === 2 && ultima === 'ID' && primeira in ALIAS_DE_REFERENCIA) {
    return `${ALIAS_DE_REFERENCIA[primeira]}Id`;
  }
  return emCamelCase(partes);
}

/** Colunas com prefixo de indicador que guardam texto, como o papel do ator (`Fornecedor`). */
const TEXTOS_COM_PREFIXO_DE_INDICADOR = new Set(['ATCL_IN_PAPEL']);

/** Indicadores 0/1 (`IN_*` e `IND_*`) viram booleanos; o nulo é preservado. */
const ehIndicador = (coluna) => ['IN', 'IND'].includes(coluna.split('_')[1]) && !TEXTOS_COM_PREFIXO_DE_INDICADOR.has(coluna);

function converterIndicador(valor, contexto) {
  if (valor === null || valor === 0 || valor === 1) {
    return valor === null ? null : valor === 1;
  }
  throw new ErroCarregamentoDeDados(`Indicador fora de 0 e 1 em ${contexto}: ${valor}`);
}

function exigirColunasEsperadas(tabela, colunas) {
  const esperadas = COLUNAS_ESPERADAS[tabela];
  const obtidas = colunas.map((coluna) => coluna.nome);
  const inesperadas = obtidas.filter((nome) => !esperadas.includes(nome));
  const ausentes = esperadas.filter((nome) => !obtidas.includes(nome));
  if (inesperadas.length > 0 || ausentes.length > 0) {
    throw new ErroCarregamentoDeDados(
      `Estrutura divergente na tabela ${tabela}: colunas inesperadas [${inesperadas}], colunas ausentes [${ausentes}]`,
    );
  }
}

/** Monta, para cada coluna, o nome do campo e a função que converte o valor lido. */
function prepararColunas(tabela, colunas) {
  const nomes = new Set();
  return colunas.map((coluna) => {
    const campo = nomeDoCampo(coluna.nome);
    if (nomes.has(campo)) {
      throw new ErroCarregamentoDeDados(`Campo repetido na tabela ${tabela}: ${campo}`);
    }
    nomes.add(campo);
    const contexto = `${tabela}.${coluna.nome}`;
    let converter = (valor) => valor;
    if (coluna.decimal) {
      converter = (valor) => (valor === null ? null : Decimal.de(valor));
    } else if (ehIndicador(coluna.nome)) {
      converter = (valor) => converterIndicador(valor, contexto);
    }
    return { campo, converter };
  });
}

/**
 * Converte o JSON de uma tabela em linhas imutáveis com campos nomeados. Valores de colunas
 * decimais, que o arquivo guarda como texto, viram `Decimal`.
 *
 * @param {string} tabela nome da tabela, igual ao nome do arquivo sem extensão
 * @param {any} conteudo JSON no formato `{ procedencia, colunas, linhas }`
 * @returns {ReadonlyArray<Readonly<Record<string, any>>>}
 */
export function converterTabela(tabela, conteudo) {
  if (!Array.isArray(conteudo?.colunas) || !Array.isArray(conteudo?.linhas)) {
    throw new ErroCarregamentoDeDados(`Conteúdo inválido para a tabela ${tabela}`);
  }
  exigirColunasEsperadas(tabela, conteudo.colunas);
  const colunas = prepararColunas(tabela, conteudo.colunas);
  const linhas = conteudo.linhas.map((valores, posicao) => {
    if (valores.length !== colunas.length) {
      throw new ErroCarregamentoDeDados(`Linha ${posicao} da tabela ${tabela} tem ${valores.length} valores`);
    }
    const linha = {};
    colunas.forEach(({ campo, converter }, indice) => {
      linha[campo] = converter(valores[indice]);
    });
    return Object.freeze(linha);
  });
  return Object.freeze(linhas);
}
