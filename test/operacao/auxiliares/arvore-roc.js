/*
 * Comparação da árvore JSON do resultado com a do gabarito, folha a folha, nos dois sentidos.
 */

const ehObjeto = (valor) => valor !== null && typeof valor === 'object';

/**
 * Compara a árvore esperada com a obtida, folha a folha, ignorando os campos excluídos.
 * @returns {{ comparados: number, iguais: number, diferencas: string[] }}
 */
export function compararArvores(esperado, obtido, excluidos = new Set(), caminho = '$') {
  const resultado = { comparados: 0, iguais: 0, diferencas: [] };
  const acumular = (parcial) => {
    resultado.comparados += parcial.comparados;
    resultado.iguais += parcial.iguais;
    resultado.diferencas.push(...parcial.diferencas);
  };
  if (ehObjeto(esperado) && ehObjeto(obtido)) {
    const chaves = new Set([...Object.keys(esperado), ...Object.keys(obtido)].filter((c) => !excluidos.has(c)));
    for (const chave of chaves) {
      const sufixo = Array.isArray(esperado) ? `[${chave}]` : `.${chave}`;
      if (!(chave in esperado)) {
        resultado.diferencas.push(`${caminho}${sufixo}: campo a mais no motor`);
        continue;
      }
      if (!(chave in obtido)) {
        resultado.comparados += 1;
        resultado.diferencas.push(`${caminho}${sufixo}: ausente no motor (esperado ${JSON.stringify(esperado[chave])})`);
        continue;
      }
      acumular(compararArvores(esperado[chave], obtido[chave], excluidos, `${caminho}${sufixo}`));
    }
    return resultado;
  }
  resultado.comparados = 1;
  if (String(esperado) === String(obtido) && ehObjeto(esperado) === ehObjeto(obtido)) resultado.iguais = 1;
  else resultado.diferencas.push(`${caminho}: esperado ${JSON.stringify(esperado)}, obtido ${JSON.stringify(obtido)}`);
  return resultado;
}

/** Valor de um caminho como `objetos[0].tribCalc.IS.vIS` numa árvore. */
export function lerCaminho(arvore, caminho) {
  return caminho
    .replace(/\[(\d+)]/g, '.$1')
    .split('.')
    .reduce((atual, chave) => (ehObjeto(atual) ? atual[chave] : undefined), arvore);
}
