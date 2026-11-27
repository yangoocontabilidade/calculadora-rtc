import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { decomporModelo, substituirMarcadores } from '../../../src/calculo/memoria/index.js';

describe('decomposição do modelo em trechos', () => {
  test('alterna literais e marcadores', () => {
    assert.deepEqual(decomporModelo('a [x] b [y]'), [
      { texto: 'a ', chave: null },
      { texto: null, chave: 'x' },
      { texto: ' b ', chave: null },
      { texto: null, chave: 'y' },
    ]);
  });

  test('marcadores colados não geram literal vazio entre eles', () => {
    assert.deepEqual(decomporModelo('[x][y]'), [
      { texto: null, chave: 'x' },
      { texto: null, chave: 'y' },
    ]);
  });

  test('colchete aberto sem fechamento encerra a decomposição como literal', () => {
    assert.deepEqual(decomporModelo('a [x] b [y'), [
      { texto: 'a ', chave: null },
      { texto: null, chave: 'x' },
      { texto: ' b [y', chave: null },
    ]);
  });

  test('a chave vai até o primeiro fechamento, mesmo contendo outro colchete aberto', () => {
    assert.deepEqual(decomporModelo('[a[b]c]'), [
      { texto: null, chave: 'a[b' },
      { texto: 'c]', chave: null },
    ]);
  });
});

describe('substituição de marcadores', () => {
  const valores = { norma: 'Art. 1', base_calculo: '0E-8' };

  test('substitui cada ocorrência pelo valor da chave', () => {
    assert.equal(substituirMarcadores('[norma] e [norma]: R$ [base_calculo]', valores), 'Art. 1 e Art. 1: R$ 0E-8');
  });

  test('marcador sem valor, inclusive o vazio, vira texto vazio', () => {
    assert.equal(substituirMarcadores('x[desconhecido]y[]z', valores), 'xyz');
  });

  test('modelo sem colchete aberto volta como veio, com o colchete fechado solto', () => {
    assert.equal(substituirMarcadores('sem marcador] aqui', valores), 'sem marcador] aqui');
  });

  test('chave herdada do protótipo não é valor', () => {
    assert.equal(substituirMarcadores('[toString]', valores), '');
  });

  test('colchete sem fechamento permanece no texto', () => {
    assert.equal(substituirMarcadores('[norma] [base_calculo', valores), 'Art. 1 [base_calculo');
  });
});
