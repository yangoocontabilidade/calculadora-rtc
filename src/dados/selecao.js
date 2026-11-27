/**
 * Primitivas de seleção compartilhadas pelas consultas: vigência, prefixo de código e
 * agrupamento de linhas. Todas reproduzem a semântica dos comandos SQL do sistema oficial.
 */

const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Garante que a data de referência está no formato `yyyy-MM-dd`, o mesmo em que as tabelas
 * guardam suas vigências, de modo que a comparação de texto coincide com a cronológica.
 *
 * @param {string} data
 * @returns {string}
 */
export function exigirData(data) {
  if (typeof data !== 'string' || !FORMATO_DATA.test(data)) {
    throw new TypeError(`Data de referência deve estar no formato yyyy-MM-dd: ${data}`);
  }
  return data;
}

/**
 * Vigência inclusiva nos dois extremos, com fim nulo para vigência aberta. Início nulo nunca
 * é vigente, como na comparação SQL com nulo.
 *
 * @param {{ inicioVigencia: string | null, fimVigencia: string | null }} linha
 * @param {string} data
 */
export function vigente(linha, data) {
  const { inicioVigencia, fimVigencia } = linha;
  return inicioVigencia !== null && inicioVigencia <= data && (fimVigencia === null || fimVigencia >= data);
}

/**
 * Vigência das consultas que escrevem o intervalo com `COALESCE`: início nulo equivale a texto
 * vazio e, portanto, a vigência já iniciada.
 *
 * @param {{ inicioVigencia: string | null, fimVigencia: string | null }} linha
 * @param {string} data
 */
export function vigenteComInicioAberto(linha, data) {
  return (linha.inicioVigencia ?? '') <= data && (linha.fimVigencia === null || linha.fimVigencia >= data);
}

/**
 * `codigoDaTabela` é prefixo de `codigo` quando é igual ao início de `codigo` com o mesmo
 * comprimento. Código ausente nunca casa. Sem normalização e com diferença entre maiúsculas
 * e minúsculas.
 *
 * @param {string} codigoDaTabela
 * @param {string | null | undefined} codigo
 */
export function ehPrefixo(codigoDaTabela, codigo) {
  return typeof codigo === 'string' && codigo.startsWith(codigoDaTabela);
}

/**
 * Agrupa linhas por chave, preservando a ordem de leitura dentro de cada grupo.
 *
 * @template T
 * @param {ReadonlyArray<T>} linhas
 * @param {(linha: T) => unknown} chave
 * @returns {Map<unknown, T[]>}
 */
export function agruparPor(linhas, chave) {
  const grupos = new Map();
  for (const linha of linhas) {
    const valor = chave(linha);
    if (!grupos.has(valor)) grupos.set(valor, []);
    grupos.get(valor).push(linha);
  }
  return grupos;
}

/**
 * Índice de linhas por código, para achar as linhas cujo código é prefixo de um código dado.
 *
 * @template T
 * @param {ReadonlyArray<T>} linhas
 * @param {(linha: T) => string} codigoDe
 */
export function criarIndicePorPrefixo(linhas, codigoDe) {
  const porCodigo = agruparPor(linhas, codigoDe);
  return {
    /**
     * Linhas cujo código é prefixo de `codigo`, do prefixo mais longo para o mais curto. Entre
     * linhas de mesmo comprimento vale a ordem de leitura da tabela.
     * @param {string | null | undefined} codigo
     * @returns {T[]}
     */
    candidatas(codigo) {
      if (typeof codigo !== 'string') return [];
      const encontradas = [];
      for (let tamanho = codigo.length; tamanho >= 0; tamanho -= 1) {
        encontradas.push(...(porCodigo.get(codigo.slice(0, tamanho)) ?? []));
      }
      return encontradas;
    },
  };
}
