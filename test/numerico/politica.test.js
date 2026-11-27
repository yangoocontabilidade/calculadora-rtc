import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import {
  Decimal,
  PRECISAO_INTERNA,
  arredondarInterno,
  dividir,
  dividirPorCem,
  multiplicar,
  multiplicarPorCem,
  subtrair,
  totalizar,
} from '../../src/numerico/index.js';

const d = (texto) => Decimal.de(texto);

describe('política de precisão interna', () => {
  test('a escala interna é oito', () => {
    assert.equal(PRECISAO_INTERNA, 8);
  });

  test('percentual vira fração com oito casas', () => {
    assert.equal(dividirPorCem(d('30')).paraTexto(), '0.30000000');
    assert.equal(dividirPorCem(d('5')).paraTexto(), '0.05000000');
    assert.equal(dividirPorCem(d('0.5')).paraTexto(), '0.00500000');
    assert.equal(dividirPorCem(d('0')).paraTexto(), '0E-8');
    assert.equal(dividirPorCem(d('26.5')).paraTexto(), '0.26500000');
  });

  test('divisão geral usa oito casas', () => {
    assert.equal(dividir(d('1'), d('2')).paraTexto(), '0.50000000');
    assert.equal(dividir(d('1'), d('3')).paraTexto(), '0.33333333');
  });

  test('multiplicação e subtração arredondam no fim, não em cada passo', () => {
    assert.equal(multiplicar(d('0.00000003'), d('0.5')).paraTexto(), '2E-8');
    assert.equal(multiplicar(d('0.00000005'), d('0.5')).paraTexto(), '2E-8');
    assert.equal(multiplicar(d('100'), d('0.265')).paraTexto(), '26.50000000');
    assert.equal(subtrair(d('1'), d('0.123456789')).paraTexto(), '0.87654321');
  });

  test('arredondarInterno fixa oito casas', () => {
    assert.equal(arredondarInterno(d('1.5')).paraTexto(), '1.50000000');
    assert.equal(arredondarInterno(d('0.123456785')).paraTexto(), '0.12345678');
    assert.equal(arredondarInterno(d('0.123456795')).paraTexto(), '0.12345680');
  });

  test('operando ausente resulta em ausente, diferente de zero', () => {
    assert.equal(dividirPorCem(null), null);
    assert.equal(arredondarInterno(undefined), null);
    assert.equal(multiplicar(d('1'), null), null);
    assert.equal(subtrair(null, d('1')), null);
    assert.equal(dividir(d('1'), undefined), null);
    assert.equal(multiplicarPorCem(null), null);
  });

  test('multiplicar por cem é exato e mantém a escala do operando', () => {
    assert.equal(multiplicarPorCem(d('0.12345678')).paraTexto(), '12.34567800');
    assert.ok(multiplicarPorCem(d('0.12345678')).igual('12.345678'));
  });

  test('totalizar soma sem arredondar', () => {
    const total = totalizar([d('0.1'), d('0.2'), d('0.30000001')]);
    assert.equal(total.paraTexto(), '0.60000001');
    assert.equal(totalizar([]).paraTexto(), '0');
  });

  test('a soma dos valores sem arredondar difere da soma dos arredondados', () => {
    const itens = ['0.125', '0.125', '0.125', '0.125'].map(d);
    const exata = totalizar(itens).arredondar(2).paraTextoPlano();
    const dosArredondados = totalizar(itens.map((item) => item.arredondar(2))).paraTextoPlano();
    assert.equal(exata, '0.50');
    assert.equal(dosArredondados, '0.48');
  });
});

describe('restrições do módulo numérico', () => {
  const pasta = join(fileURLToPath(new URL('../../src/numerico', import.meta.url)));
  const proibidos = ['parseFloat', 'toFixed', 'toPrecision', 'Math.round', 'Math.floor', 'Math.ceil', 'Number('];

  test('nenhum arquivo usa ponto flutuante para calcular', () => {
    for (const arquivo of readdirSync(pasta).filter((nome) => nome.endsWith('.js'))) {
      const texto = readFileSync(join(pasta, arquivo), 'utf8');
      for (const termo of proibidos) {
        assert.ok(!texto.includes(termo), `${arquivo} usa ${termo}`);
      }
    }
  });
});
