import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal, ErroAritmetico } from '../../src/numerico/index.js';

const d = (texto) => Decimal.de(texto);

describe('leitura', () => {
  test('texto preserva valor e escala', () => {
    assert.equal(d('7720').escala, 0);
    assert.equal(d('7720.00').escala, 2);
    assert.equal(d('-0.125').valorNaoEscalado, -125n);
    assert.equal(d('1.50').paraTexto(), '1.50');
  });

  test('aceita expoente e formas curtas', () => {
    assert.equal(d('1E+2').paraTextoPlano(), '100');
    assert.equal(d('1.5e-7').escala, 8);
    assert.equal(d('.5').paraTexto(), '0.5');
    assert.equal(d('5.').paraTexto(), '5');
  });

  test('rejeita texto inválido', () => {
    for (const texto of ['', '.', 'abc', '1,5', ' 1', '1 ', '--1', '1e', 'Infinity']) {
      assert.throws(() => d(texto), ErroAritmetico, texto);
    }
  });

  test('número é convertido pelo texto mais curto e limitado a 15 dígitos significativos', () => {
    assert.equal(Decimal.de(0.1).paraTexto(), '0.1');
    assert.equal(Decimal.de(2.675).paraTexto(), '2.675');
    assert.equal(Decimal.de(1e-7).paraTexto(), '1E-7');
    assert.equal(Decimal.de(123456789012345).paraTexto(), '123456789012345');
    assert.throws(() => Decimal.de(1234567890123456), ErroAritmetico);
    assert.throws(() => Decimal.de(0.1 + 0.2), ErroAritmetico);
    assert.throws(() => Decimal.de(NaN), ErroAritmetico);
    assert.throws(() => Decimal.de(Infinity), ErroAritmetico);
  });

  test('bigint e Decimal são aceitos; outros tipos não', () => {
    assert.equal(Decimal.de(5n).paraTexto(), '5');
    const valor = d('1.5');
    assert.equal(Decimal.de(valor), valor);
    assert.throws(() => Decimal.de(null), ErroAritmetico);
    assert.throws(() => Decimal.de({}), ErroAritmetico);
  });
});

describe('escala das operações exatas', () => {
  test('soma e subtração usam a maior escala', () => {
    assert.equal(d('1.5').somar('2.25').paraTexto(), '3.75');
    assert.equal(d('1.5').subtrair('1.50').paraTexto(), '0.00');
    assert.equal(d('10').subtrair('0.00000001').paraTexto(), '9.99999999');
  });

  test('multiplicação soma as escalas e não perde dígitos', () => {
    const produto = d('0.12345678').multiplicar('0.12345678');
    assert.equal(produto.escala, 16);
    assert.equal(produto.paraTexto(), '0.0152415765279684');
    assert.equal(d('100.00').multiplicar('0.5').paraTexto(), '50.000');
  });

  test('soma de lista é exata e independe da ordem', () => {
    const valores = ['0.1', '0.2', '0.30000001', '-0.05', '1000000.123456789'];
    const direta = Decimal.somar(valores.map(d));
    const inversa = Decimal.somar(valores.map(d).reverse());
    assert.ok(direta.identico(inversa));
    assert.equal(direta.paraTexto(), '1000000.673456799');
    assert.equal(Decimal.somar([]).paraTexto(), '0');
  });

  test('0.1 + 0.2 é exatamente 0.3', () => {
    assert.ok(d('0.1').somar('0.2').igual('0.3'));
  });
});

describe('arredondamento com empate para o par', () => {
  const casos = [
    ['0.125', 2, '0.12'],
    ['0.135', 2, '0.14'],
    ['0.145', 2, '0.14'],
    ['2.675', 2, '2.68'],
    ['0.005', 2, '0.00'],
    ['0.015', 2, '0.02'],
    ['1.005', 2, '1.00'],
    ['0.12500001', 2, '0.13'],
    ['0.00499999', 2, '0.00'],
    ['-0.125', 2, '-0.12'],
    ['-0.135', 2, '-0.14'],
    ['-0.005', 2, '0.00'],
    ['0.00015', 4, '0.0002'],
    ['0.00005', 4, '0.0000'],
    ['12.34565', 4, '12.3456'],
    ['12.34575', 4, '12.3458'],
    ['0.000000015', 8, '0.00000002'],
    ['0.000000025', 8, '0.00000002'],
    ['1234567890123.456', 2, '1234567890123.46'],
  ];
  for (const [entrada, escala, esperado] of casos) {
    test(`${entrada} com ${escala} casas dá ${esperado}`, () => {
      assert.equal(d(entrada).arredondar(escala).paraTextoPlano(), esperado);
    });
  }

  test('aumentar a escala é exato e arredondar é idempotente', () => {
    assert.equal(d('1.5').arredondar(8).paraTexto(), '1.50000000');
    const uma = d('2.675').arredondar(2);
    assert.ok(uma.identico(uma.arredondar(2)));
  });

  test('escala negativa é arredondada pelas mesmas regras', () => {
    assert.equal(d('1250').arredondar(-2).paraTexto(), '1.2E+3');
    assert.equal(d('1350').arredondar(-2).paraTexto(), '1.4E+3');
  });
});

describe('divisão com número fixo de dígitos significativos', () => {
  const casos = [
    ['0.3', '0.7', '0.4285714285714285714285714285714286'],
    ['1', '3', '0.3333333333333333333333333333333333'],
    ['2', '3', '0.6666666666666666666666666666666667'],
    ['-2', '3', '-0.6666666666666666666666666666666667'],
    ['2', '-3', '-0.6666666666666666666666666666666667'],
    ['5', '100', '0.05'],
    ['100', '100', '1'],
    ['1', '8', '0.125'],
    ['10', '4', '2.5'],
    ['1.00', '1', '1.00'],
    ['50', '100', '0.5'],
    ['7', '1000000', '0.000007'],
    ['1', '7000000', '1.428571428571428571428571428571429E-7'],
    ['12345678901234567890', '3', '4115226300411522630'],
  ];
  for (const [a, b, esperado] of casos) {
    test(`${a} / ${b}`, () => {
      assert.equal(d(a).dividir(b).paraTexto(), esperado);
    });
  }

  test('quociente com mais de 34 dígitos inteiros mantém o valor', () => {
    const resultado = d('1').dividir('0.0000000000000000000000000000000000001');
    assert.ok(resultado.igual('1E+37'));
  });

  test('arredondamento que propaga o transporte mantém 34 dígitos', () => {
    const quase = d('0.' + '9'.repeat(34) + '5');
    const resultado = quase.dividir('1');
    assert.ok(resultado.igual('1'));
    assert.equal(resultado.valorNaoEscalado.toString().length, 34);
  });

  test('dividendo zero preserva a escala preferida', () => {
    assert.equal(d('0.00').dividir('3').paraTexto(), '0.00');
    assert.equal(d('0').dividir('0.01').paraTexto(), '0E+2');
  });

  test('divisão por zero lança o mesmo erro do original', () => {
    assert.throws(() => d('1').dividir('0'), { name: 'ErroAritmetico', message: 'Division by zero' });
    assert.throws(() => d('1').dividirComEscala('0.00', 8), ErroAritmetico);
  });

  test('precisão diferente de 34 é respeitada', () => {
    assert.equal(d('1').dividir('3', 5).paraTexto(), '0.33333');
    assert.equal(d('2').dividir('3', 5).paraTexto(), '0.66667');
  });
});

describe('divisão com escala fixa', () => {
  const casos = [
    ['30', '100', 8, '0.30000000'],
    ['5', '100', 8, '0.05000000'],
    ['1', '2', 8, '0.50000000'],
    ['1', '3', 8, '0.33333333'],
    ['2', '3', 8, '0.66666667'],
    ['0.5', '100', 8, '0.00500000'],
    ['1', '8', 2, '0.12'],
    ['3', '8', 2, '0.38'],
    ['-1', '8', 2, '-0.12'],
    ['1.5', '0.02', 2, '75.00'],
    ['1000', '3', 0, '333'],
  ];
  for (const [a, b, escala, esperado] of casos) {
    test(`${a} / ${b} com ${escala} casas`, () => {
      assert.equal(d(a).dividirComEscala(b, escala).paraTextoPlano(), esperado);
    });
  }
});

describe('formas textuais', () => {
  test('notação científica do BigDecimal', () => {
    assert.equal(d('0').arredondar(8).paraTexto(), '0E-8');
    assert.equal(new Decimal(1n, 8).paraTexto(), '1E-8');
    assert.equal(new Decimal(1n, 7).paraTexto(), '1E-7');
    assert.equal(new Decimal(1n, 6).paraTexto(), '0.000001');
    assert.equal(new Decimal(-15n, 8).paraTexto(), '-1.5E-7');
    assert.equal(new Decimal(0n, 2).paraTexto(), '0.00');
    assert.equal(new Decimal(0n, -2).paraTexto(), '0E+2');
    assert.equal(new Decimal(1n, -2).paraTexto(), '1E+2');
    assert.equal(new Decimal(12345n, -3).paraTexto(), '1.2345E+7');
    assert.equal(new Decimal(12345n, 2).paraTexto(), '123.45');
    assert.equal(new Decimal(-5n, 0).paraTexto(), '-5');
  });

  test('forma plana nunca usa expoente', () => {
    assert.equal(new Decimal(1n, 8).paraTextoPlano(), '0.00000001');
    assert.equal(new Decimal(1n, -2).paraTextoPlano(), '100');
    assert.equal(new Decimal(0n, -2).paraTextoPlano(), '0');
    assert.equal(new Decimal(-5n, 3).paraTextoPlano(), '-0.005');
    assert.equal(new Decimal(0n, 8).paraTextoPlano(), '0.00000000');
  });

  test('toString usa a forma do BigDecimal', () => {
    assert.equal(`${d('0').arredondar(8)}`, '0E-8');
  });
});

describe('operações auxiliares', () => {
  test('removerZerosDireita', () => {
    assert.equal(d('0.2000').removerZerosDireita().paraTexto(), '0.2');
    assert.equal(d('100').removerZerosDireita().escala, -2);
    assert.equal(d('0.000').removerZerosDireita().escala, 0);
    assert.equal(d('60.0000').removerZerosDireita().paraTexto(), '6E+1');
  });

  test('deslocarVirgulaDireita nunca deixa a escala negativa', () => {
    assert.equal(d('0.12345678').deslocarVirgulaDireita(2).escala, 6);
    assert.equal(d('0.12345678').deslocarVirgulaDireita(2).paraTexto(), '12.345678');
    assert.equal(d('5').deslocarVirgulaDireita(2).paraTexto(), '500');
    assert.equal(d('5').deslocarVirgulaDireita(2).escala, 0);
  });

  test('paraInteiro trunca em direção a zero', () => {
    assert.equal(d('2.99999').paraInteiro(), 2n);
    assert.equal(d('-2.99999').paraInteiro(), -2n);
    assert.equal(new Decimal(1n, -2).paraInteiro(), 100n);
  });

  test('comparação ignora a escala, identidade não', () => {
    assert.equal(d('1.0').comparar('1.00'), 0);
    assert.equal(d('1.1').comparar('1.09'), 1);
    assert.equal(d('-1').comparar('0'), -1);
    assert.ok(d('1.0').igual('1.00'));
    assert.ok(!d('1.0').identico(d('1.00')));
    assert.ok(d('1.0').identico(d('1.0')));
  });

  test('sinal, zero e negação', () => {
    assert.equal(d('-0.001').sinal(), -1);
    assert.equal(d('0.00').sinal(), 0);
    assert.ok(d('0.00').ehZero());
    assert.equal(d('3').negar().paraTexto(), '-3');
  });

  test('instâncias são imutáveis', () => {
    const valor = d('1.5');
    assert.ok(Object.isFrozen(valor));
    valor.somar('1');
    assert.equal(valor.paraTexto(), '1.5');
  });
});

describe('propriedades', () => {
  function gerador(semente) {
    let estado = semente;
    return () => {
      estado = (estado * 6364136223846793005n + 1442695040888963407n) & 0xffffffffffffffffn;
      return estado >> 11n;
    };
  }

  function sorteio(proximo) {
    const escala = Number(proximo() % 9n);
    const magnitude = proximo() % 10n ** 18n;
    const negativo = proximo() % 2n === 0n;
    return new Decimal(negativo ? -magnitude : magnitude, escala);
  }

  test('soma e produto são comutativos e a soma é associativa', () => {
    const proximo = gerador(42n);
    for (let i = 0; i < 300; i += 1) {
      const a = sorteio(proximo);
      const b = sorteio(proximo);
      const c = sorteio(proximo);
      assert.ok(a.somar(b).igual(b.somar(a)));
      assert.ok(a.multiplicar(b).igual(b.multiplicar(a)));
      assert.ok(a.somar(b).somar(c).igual(a.somar(b.somar(c))));
      assert.ok(a.somar(b).subtrair(b).igual(a));
      assert.ok(a.multiplicar(b.somar(c)).igual(a.multiplicar(b).somar(a.multiplicar(c))));
    }
  });

  test('reordenar uma lista não altera a soma', () => {
    const proximo = gerador(7n);
    const valores = Array.from({ length: 50 }, () => sorteio(proximo));
    const embaralhados = [...valores].sort(() => (proximo() % 2n === 0n ? -1 : 1));
    assert.ok(Decimal.somar(valores).igual(Decimal.somar(embaralhados)));
  });

  test('arredondar a duas casas fica a no máximo meio centavo do original', () => {
    const proximo = gerador(99n);
    const meioCentavo = d('0.005');
    for (let i = 0; i < 300; i += 1) {
      const valor = sorteio(proximo);
      const diferenca = valor.subtrair(valor.arredondar(2));
      const modulo = diferenca.sinal() < 0 ? diferenca.negar() : diferenca;
      assert.ok(modulo.comparar(meioCentavo) <= 0);
    }
  });

  test('o quociente de escala fixa confere com o produto', () => {
    const proximo = gerador(2024n);
    for (let i = 0; i < 300; i += 1) {
      const a = sorteio(proximo);
      let b = sorteio(proximo);
      if (b.ehZero()) {
        b = d('7');
      }
      const quociente = a.dividirComEscala(b, 8);
      const erro = quociente.multiplicar(b).subtrair(a);
      const modulo = erro.sinal() < 0 ? erro.negar() : erro;
      const limite = (b.sinal() < 0 ? b.negar() : b).multiplicar(new Decimal(5n, 9));
      assert.ok(modulo.comparar(limite) <= 0);
    }
  });
});

describe('limite de dígitos significativos', () => {
  test('valores dentro do limite não mudam', () => {
    const valor = d('123.456');
    assert.equal(valor.limitarPrecisao(34), valor);
  });

  test('arredonda com empate para o par', () => {
    assert.equal(
      d('1234567890123456789012345678901234567890').limitarPrecisao(34).paraTexto(),
      '1.234567890123456789012345678901235E+39',
    );
    assert.equal(d('1234567890123456789012345678901234').limitarPrecisao(5).paraTexto(), '1.2346E+33');
    assert.equal(d('12345').limitarPrecisao(4).paraTexto(), '1.234E+4');
    assert.equal(d('12355').limitarPrecisao(4).paraTexto(), '1.236E+4');
  });

  test('o transporte do arredondamento volta ao limite', () => {
    const resultado = d('9'.repeat(35)).limitarPrecisao(34);
    assert.ok(resultado.igual(10n ** 35n));
    assert.equal(resultado.valorNaoEscalado.toString().length, 34);
  });
});
