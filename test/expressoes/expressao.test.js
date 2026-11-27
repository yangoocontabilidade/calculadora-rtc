import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Decimal, ErroAritmetico, arredondarInterno } from '../../src/numerico/index.js';
import { compilarExpressao, ErroAvaliacao, ErroExpressao } from '../../src/expressoes/index.js';

const d = (texto) => Decimal.de(texto);

function avaliar(texto, variaveis = {}) {
  return compilarExpressao(texto).avaliar(variaveis);
}

describe('casos do avaliador original', () => {
  test('5/100 devolve fração, não divisão inteira', () => {
    assert.equal(avaliar('5/100').paraTexto(), '0.05000000');
  });

  test('1/2', () => {
    assert.equal(avaliar('1/2').paraTexto(), '0.50000000');
  });

  test('valor * (3/4) com valor 100', () => {
    assert.equal(avaliar('valor * (3/4)', { valor: d('100') }).paraTexto(), '75.00000000');
  });

  test('expressão com divisão literal e com decimal explícito dão o mesmo valor', () => {
    const variaveis = { quantidade: d('7720'), aliquotaAdRemSecundaria: d('0.1922') };
    const esperado = arredondarInterno(
      d('0.05').multiplicar('7720').multiplicar('0.4285714').multiplicar('0.1922'),
    );
    assert.ok(avaliar('(5/100)*quantidade*0.4285714*aliquotaAdRemSecundaria', variaveis).identico(esperado));
    assert.ok(avaliar('0.05*quantidade*0.4285714*aliquotaAdRemSecundaria', variaveis).identico(esperado));
    assert.equal(esperado.paraTexto(), '31.79536931');
  });
});

describe('análise do texto', () => {
  test('espaços são ignorados', () => {
    assert.ok(avaliar('  1 +\t2\n* 3 ').igual('7'));
  });

  test('precedência e associatividade à esquerda', () => {
    assert.ok(avaliar('2+3*4').igual('14'));
    assert.ok(avaliar('(2+3)*4').igual('20'));
    assert.ok(avaliar('10-4-3').igual('3'));
    assert.ok(avaliar('100/10/5').igual('2'));
    assert.ok(avaliar('2*3/4').igual('1.5'));
    assert.ok(avaliar('1-2+3').igual('2'));
  });

  test('rejeita o que está fora da gramática', () => {
    const invalidos = ['', '   ', '1+', '*2', '(1', '1)', '()', '1 2', 'a b', '-1', '+1', '1 + -2', '.5', '1.', '1e5',
      '2x', 'a.b', 'f(1)', '1%2', '1==1', 'a?b:c', '"texto"', '1,5', '$a'];
    for (const texto of invalidos) {
      assert.throws(() => compilarExpressao(texto), ErroExpressao, JSON.stringify(texto));
    }
  });

  test('a mensagem de erro indica a posição', () => {
    assert.throws(() => compilarExpressao('1 + #'), (erro) => erro.posicao === 4 && /posição 4/.test(erro.message));
  });

  test('lista as variáveis citadas, sem repetição', () => {
    const expressao = compilarExpressao('a*b + a*(c-1)');
    assert.deepEqual([...expressao.variaveis].sort(), ['a', 'b', 'c']);
  });

  test('vocabulário restringe os nomes aceitos', () => {
    const vocabulario = new Set(['a', 'b']);
    assert.doesNotThrow(() => compilarExpressao('a+b', { vocabulario }));
    assert.throws(() => compilarExpressao('a+c', { vocabulario }), /fora do vocabulário: c/);
  });

  test('os nomes diferenciam maiúsculas de minúsculas', () => {
    assert.throws(() => avaliar('Valor', { valor: d('1') }), ErroAvaliacao);
  });
});

describe('semântica numérica', () => {
  test('o resultado tem escala 8 com empate para o par', () => {
    assert.equal(avaliar('0').paraTexto(), '0E-8');
    assert.equal(avaliar('1.00').paraTexto(), '1.00000000');
    assert.equal(avaliar('0.000000005*1').paraTexto(), '0E-8');
    assert.equal(avaliar('0.000000015*1').paraTexto(), '2E-8');
    assert.equal(avaliar('0.000000025*1').paraTexto(), '2E-8');
  });

  test('um único arredondamento no fim, não um por operação', () => {
    const variaveis = { a: d('0.000000015'), b: d('0.3') };
    assert.equal(avaliar('a*b*100000', variaveis).paraTexto(), '0.00045000');
    assert.equal(avaliar('(a*b)*100000', variaveis).paraTexto(), '0.00045000');
    assert.equal(avaliar('a*b', variaveis).paraTexto(), '0E-8');
  });

  test('variável isolada volta sem arredondar e com a escala original', () => {
    assert.equal(avaliar('quantidade', { quantidade: d('7720') }).paraTexto(), '7720');
    assert.equal(avaliar(' quantidade ', { quantidade: d('7720.0000') }).paraTexto(), '7720.0000');
    assert.equal(avaliar('x', { x: d('0.123456789') }).paraTexto(), '0.123456789');
  });

  test('variável entre parênteses é uma expressão e passa pelo arredondamento', () => {
    assert.equal(avaliar('(x)', { x: d('0.123456789') }).paraTexto(), '0.12345679');
  });

  test('divisão usa 34 dígitos significativos e depois escala 8', () => {
    assert.equal(avaliar('pBio/(1-pBio)', { pBio: d('0.30000000') }).paraTexto(), '0.42857143');
    assert.equal(avaliar('1/3').paraTexto(), '0.33333333');
    assert.equal(avaliar('2/3').paraTexto(), '0.66666667');
  });

  test('divisão por zero lança erro', () => {
    assert.throws(() => avaliar('1/0'), { name: 'ErroAritmetico', message: 'Division by zero' });
    assert.throws(() => avaliar('1/(2-2)'), ErroAritmetico);
    assert.throws(() => avaliar('1/x', { x: d('0.00') }), ErroAritmetico);
  });

  test('soma, subtração e produto respeitam o limite de 34 dígitos significativos', () => {
    const grande = d('0.12345678901234567890123');
    const produto = grande.multiplicar(grande);
    assert.ok(produto.valorNaoEscalado.toString().length > 34);
    const esperado = produto.limitarPrecisao(34).arredondar(8);
    assert.ok(avaliar('a*a', { a: grande }).identico(esperado));
  });

  test('operandos pequenos nunca são alterados pelo limite', () => {
    assert.equal(avaliar('0.12345678*0.12345678').paraTexto(), '0.01524158');
  });

  test('variável ausente ou sem valor é erro', () => {
    assert.throws(() => avaliar('a+b', { a: d('1') }), /Variável não definida: b/);
    assert.throws(() => avaliar('a+b', { a: d('1'), b: null }), /Valor não mapeado corretamente: b/);
    assert.throws(() => avaliar('b', { b: null }), /Valor não mapeado corretamente: b/);
    assert.throws(() => avaliar('b', {}), /Variável não definida: b/);
  });

  test('aceita Map, objeto e textos decimais como valores', () => {
    const expressao = compilarExpressao('a+b');
    assert.equal(expressao.avaliar(new Map([['a', d('1')], ['b', d('2')]])).paraTexto(), '3.00000000');
    assert.equal(expressao.avaliar({ a: '1.5', b: '2.25' }).paraTexto(), '3.75000000');
  });

  test('nomes herdados de Object não contam como variáveis', () => {
    assert.throws(() => avaliar('toString', {}), ErroAvaliacao);
    assert.throws(() => avaliar('constructor+1', {}), ErroAvaliacao);
  });

  test('a avaliação não altera as variáveis recebidas', () => {
    const variaveis = { a: d('1') };
    avaliar('a+1', variaveis);
    assert.deepEqual(Object.keys(variaveis), ['a']);
  });
});

describe('expressões gravadas nos dados', () => {
  const tabela = JSON.parse(
    readFileSync(new URL('../../dados/tratamento_tributario.json', import.meta.url), 'utf8'),
  );
  const nomes = tabela.colunas.map((coluna) => coluna.nome);
  const colunasDeExpressao = nomes.filter((nome) => nome.startsWith('TRTR_EXPRESSAO_'));
  const textos = new Set();
  for (const linha of tabela.linhas) {
    for (const coluna of colunasDeExpressao) {
      const texto = linha[nomes.indexOf(coluna)];
      if (typeof texto === 'string' && texto.trim() !== '') {
        textos.add(texto);
      }
    }
  }

  const vocabulario = new Set([
    'aliquota', 'aliquotaAdRemPrincipal', 'aliquotaAdRemSecundaria', 'pBio', 'percentualReducao',
    'pRedutorCompraGov', 'baseCalculoInformada', 'impostoSeletivoInformado', 'impostoSeletivoCalculado',
    'quantidade', 'aliquotaEfetiva', 'baseCalculo', 'aliquotaAdValorem', 'aliquotaAdRem', 'tributoCalculado',
    'variacaoPontoPercentual', 'percentualDiferimento',
  ]);

  test('são 21 textos distintos e todos pertencem à gramática e ao vocabulário', () => {
    assert.equal(textos.size, 21);
    const usados = new Set();
    for (const texto of textos) {
      const expressao = compilarExpressao(texto, { vocabulario });
      expressao.variaveis.forEach((nome) => usados.add(nome));
    }
    assert.deepEqual([...usados].sort(), [...vocabulario].sort());
  });

  const casos = [
    ['aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)',
      { aliquota: d('0.26500000'), percentualReducao: d('0.60000000'), pRedutorCompraGov: d('50') }, '0.05300000'],
    ['aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)',
      { aliquota: d('0.26500000'), percentualReducao: d('0.00000000'), pRedutorCompraGov: d('0.0') }, '0.26500000'],
    ['baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado',
      { baseCalculoInformada: d('1000'), impostoSeletivoInformado: d('100'), impostoSeletivoCalculado: d('25.5') },
      '925.50000000'],
    ['(baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado)*(1-100/100)',
      { baseCalculoInformada: d('1000'), impostoSeletivoInformado: d('100'), impostoSeletivoCalculado: d('25.5') },
      '0E-8'],
    ['baseCalculoInformada*0.5', { baseCalculoInformada: d('12.50') }, '6.25000000'],
    ['baseCalculo*aliquotaEfetiva', { baseCalculo: d('12.50000000'), aliquotaEfetiva: d('0.01000000') }, '0.12500000'],
    ['baseCalculo*aliquotaAdValorem+quantidade*aliquotaAdRem',
      { baseCalculo: d('100'), aliquotaAdValorem: d('0.05'), quantidade: d('10'), aliquotaAdRem: d('1.5') },
      '20.00000000'],
    ['tributoCalculado*1.00', { tributoCalculado: d('3.33333333') }, '3.33333333'],
    ['(1-pBio)*aliquotaAdRemPrincipal+pBio*aliquotaAdRemSecundaria',
      { pBio: d('0.3'), aliquotaAdRemPrincipal: d('0.7925'), aliquotaAdRemSecundaria: d('0.1922') }, '0.61241000'],
    ['quantidade*aliquotaAdRemPrincipal*(1-percentualDiferimento)',
      { quantidade: d('1000'), aliquotaAdRemPrincipal: d('0.7925'), percentualDiferimento: d('1.00') }, '0E-8'],
    ['1.00', {}, '1.00000000'],
    ['0', {}, '0E-8'],
  ];
  for (const [texto, variaveis, esperado] of casos) {
    test(`${texto} dá ${esperado}`, () => {
      assert.equal(compilarExpressao(texto, { vocabulario }).avaliar(variaveis).paraTexto(), esperado);
    });
  }

  test('expressão que é só o nome de uma variável devolve o valor sem arredondar', () => {
    assert.equal(
      compilarExpressao('tributoCalculado', { vocabulario }).avaliar({ tributoCalculado: d('3.333333333') }).paraTexto(),
      '3.333333333',
    );
  });
});
