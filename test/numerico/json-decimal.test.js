import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Decimal, analisarJsonDecimal, lerJsonDecimal } from '../../src/numerico/index.js';

/** Representação comparável: cada Decimal vira texto com valor não escalado e escala. */
function normalizar(valor) {
  if (valor instanceof Decimal) return `Decimal(${valor.valorNaoEscalado},${valor.escala})`;
  if (Array.isArray(valor)) return valor.map(normalizar);
  if (valor !== null && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([chave, filho]) => [chave, normalizar(filho)]));
  }
  return valor;
}

function nativoComTextoDeOrigem(texto) {
  return JSON.parse(texto, (_chave, valor, contexto) => (typeof valor === 'number' ? Decimal.de(contexto.source) : valor));
}

describe('leitura de JSON com decimais exatos', () => {
  test('a escala do texto é preservada', () => {
    const lido = analisarJsonDecimal('{"a": 2.50, "b": 100, "c": 0.00000000, "d": 1e2, "e": -1.5E-3}');
    assert.deepEqual(normalizar(lido), {
      a: 'Decimal(250,2)',
      b: 'Decimal(100,0)',
      c: 'Decimal(0,8)',
      d: 'Decimal(1,-2)',
      e: 'Decimal(-15,4)',
    });
  });

  test('textos, escapes e literais', () => {
    const lido = analisarJsonDecimal('{"t": "a\\"b\\\\c\\/d\\n\\u00e7\\ud83d\\ude00", "v": [true, false, null], "o": {}}');
    assert.deepEqual(lido, { t: 'a"b\\c/d\nç\u{1F600}', v: [true, false, null], o: {} });
  });

  test('campo __proto__ vira campo comum, como no JSON.parse', () => {
    const lido = analisarJsonDecimal('{"__proto__": {"x": 1}}');
    assert.equal(Object.getPrototypeOf(lido), Object.prototype);
    assert.ok(Object.hasOwn(lido, '__proto__'));
  });

  test('campo repetido: vale o último', () => {
    assert.equal(analisarJsonDecimal('{"a": "1", "a": "2"}').a, '2');
  });

  test('documentos malformados são rejeitados pelos dois caminhos', () => {
    const invalidos = [
      '', '{', '{"a":}', '{"a":1,}', '[1,]', '01', '1.', '.5', '+1', 'NaN', '{a:1}', "{'a':1}",
      '"sem fim', '"\\x"', '"\\u12G4"', '"tab\tdentro"', '[1] 2', 'tru', '-', '1e',
    ];
    for (const texto of invalidos) {
      assert.throws(() => analisarJsonDecimal(texto), SyntaxError, `próprio aceitou ${JSON.stringify(texto)}`);
      assert.throws(() => JSON.parse(texto), SyntaxError, `nativo aceitou ${JSON.stringify(texto)}`);
    }
  });

  test('o caminho nativo e o próprio coincidem em todas as entradas do corpus', async () => {
    const pasta = fileURLToPath(new URL('../corpus/entradas/', import.meta.url));
    const arquivos = (await readdir(pasta, { recursive: true })).filter((nome) => nome.endsWith('.json'));
    assert.ok(arquivos.length > 0);
    for (const nome of arquivos) {
      const texto = await readFile(`${pasta}/${nome}`, 'utf8');
      assert.deepEqual(normalizar(analisarJsonDecimal(texto)), normalizar(nativoComTextoDeOrigem(texto)), nome);
      assert.deepEqual(normalizar(lerJsonDecimal(texto)), normalizar(nativoComTextoDeOrigem(texto)), nome);
    }
  });
});
