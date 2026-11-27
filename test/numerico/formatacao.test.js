import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  Decimal,
  ErroSerializacao,
  formatarAliquota,
  formatarMoeda,
  formatarQuantidade,
  serializarAliquota,
  serializarMoeda,
  serializarQuantidade,
} from '../../src/numerico/index.js';

const d = (texto) => Decimal.de(texto);

function verificar(formatar, casos) {
  for (const [entrada, esperado] of casos) {
    test(`${entrada} vira ${esperado}`, () => {
      assert.equal(formatar(d(entrada)), esperado);
    });
  }
}

describe('moeda', () => {
  verificar(formatarMoeda, [
    ['0', '0.00'],
    ['0.125', '0.12'],
    ['0.135', '0.14'],
    ['0.145', '0.14'],
    ['2.675', '2.68'],
    ['0.005', '0.00'],
    ['0.015', '0.02'],
    ['1.005', '1.00'],
    ['0.12500001', '0.13'],
    ['0.00499999', '0.00'],
    ['1234567890123.456', '1234567890123.46'],
    ['804.37', '804.37'],
    ['0E-8', '0.00'],
    ['100', '100.00'],
  ]);
});

describe('alíquota', () => {
  verificar(formatarAliquota, [
    ['0.2080', '0.208'],
    ['0.2000', '0.20'],
    ['60.0000', '60.00'],
    ['0', '0.00'],
    ['100', '100.00'],
    ['0.00005', '0.00'],
    ['0.00015', '0.0002'],
    ['12.34565', '12.3456'],
    ['12.34575', '12.3458'],
    ['0.265000', '0.265'],
    ['3.14159', '3.1416'],
    ['26.500000', '26.50'],
    ['8.5', '8.50'],
    ['0.9', '0.90'],
  ]);
});

describe('quantidade', () => {
  verificar(formatarQuantidade, [
    ['1000', '1000'],
    ['1', '1'],
    ['55.55', '55.5500'],
    ['55.5555', '55.5555'],
    ['55.550', '55.5500'],
    ['0.0001', '0.0001'],
    ['0.1', '0.1000'],
    ['0', '0'],
    ['1000.0000', '1000'],
    ['2.99999', '3.0000'],
    ['0.00004', '0.0000'],
    ['0.00015', '0.0002'],
    ['1E+2', '100'],
    ['7720.0000', '7720'],
  ]);
});

describe('serialização de saída', () => {
  const serializadores = [
    ['TDec1302', serializarMoeda, '1.005', '1.00'],
    ['TDec_0302_04', serializarAliquota, '0.2080', '0.208'],
    ['TDec_1104OpRTC', serializarQuantidade, '55.55', '55.5500'],
  ];

  for (const [tipo, serializar, entrada, esperado] of serializadores) {
    test(`${tipo}: valor, ausência e zero`, () => {
      assert.equal(serializar(d(entrada)), esperado);
      assert.equal(serializar(null), null);
      assert.equal(serializar(undefined), null);
      assert.notEqual(serializar(d('0')), null);
    });

    test(`${tipo}: negativo é rejeitado antes de arredondar`, () => {
      assert.throws(() => serializar(d('-0.001')), {
        name: 'ErroSerializacao',
        message: `Números negativos não são permitidos para ${tipo}`,
      });
      assert.throws(() => serializar(d('-0.00000001')), ErroSerializacao);
    });
  }

  test('zero negativo por arredondamento não é negativo', () => {
    assert.equal(serializarMoeda(d('0.00')), '0.00');
  });
});
