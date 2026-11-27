import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularTributos, lerOperacaoJson } from '../../src/operacao/index.js';
import { carregarRepositorio, lerArquivoOficial, oficialDisponivel } from './auxiliares/ambiente.js';

/*
 * O teste oficial de 262 itens não compara a memória de cálculo, mas o gabarito traz os textos;
 * aqui cada texto do motor é comparado com o do gabarito.
 */

const ENTRADA = 'src/test/resources/entradas/calculoscorretos/varios_itens/Teste_Varios_Itens.json';
const GABARITO = 'src/test/resources/saidas/Teste_Varios_Itens.json';

function coletarMemorias(no, caminho, destino) {
  if (no === null || typeof no !== 'object') return destino;
  for (const [chave, valor] of Object.entries(no)) {
    const atual = `${caminho}.${chave}`;
    if (chave === 'memoriaCalculo') {
      if (valor !== null && valor !== undefined) destino.set(atual, valor);
    } else {
      coletarMemorias(valor, atual, destino);
    }
  }
  return destino;
}

describe('memória de cálculo dos 262 itens contra o gabarito oficial', { skip: oficialDisponivel() ? false : 'projeto oficial indisponível' }, () => {
  test('cada texto coincide com o do gabarito', async (contexto) => {
    const [dados, textoEntrada, textoGabarito] = await Promise.all([
      carregarRepositorio(),
      lerArquivoOficial(ENTRADA),
      lerArquivoOficial(GABARITO),
    ]);
    const resultado = calcularTributos(lerOperacaoJson(textoEntrada), { dados });
    const esperadas = coletarMemorias(JSON.parse(textoGabarito), '$', new Map());
    const obtidas = coletarMemorias(resultado, '$', new Map());

    const diferentes = [...esperadas]
      .filter(([caminho, texto]) => obtidas.get(caminho) !== texto)
      .map(([caminho]) => caminho);
    const aMais = [...obtidas.keys()].filter((caminho) => !esperadas.has(caminho));

    contexto.diagnostic(`memórias no gabarito ${esperadas.size}, iguais ${esperadas.size - diferentes.length}`);
    assert.ok(esperadas.size > 0);
    assert.deepEqual(diferentes, []);
    assert.deepEqual(aMais, []);
  });
});
