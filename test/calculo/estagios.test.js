import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal } from '../../src/numerico/index.js';
import {
  ESTAGIOS_CBS_IBS,
  ESTAGIOS_IMPOSTO_SELETIVO,
  VARIAVEIS,
  VOCABULARIO,
  avaliarNoEstagio,
  expressaoPreenchida,
  montarMapaDoEstagio,
} from '../../src/calculo/index.js';
import { carregarRepositorio } from './auxiliares/item-do-corpus.js';

const d = (texto) => Decimal.de(texto);
const nomes = (estagio) => [...estagio].sort();

const CONSTANTES_DE_ZERO = ['aliquotaPadraoOuReferencia', 'aliquotaReferencia', 'aliquotaAdValorem', 'aliquotaAdRem', 'ajuste', 'redutor'];
const MONOFASIA = ['aliquotaAdRemPrincipal', 'aliquotaAdRemSecundaria', 'variacaoPontoPercentual', 'pBio'];

describe('vocabulário', () => {
  test('tem as 21 variáveis do original', () => {
    assert.equal(VOCABULARIO.size, 21);
    assert.equal(Object.keys(VARIAVEIS).length, 21);
  });

  test('toda variável usada nas expressões dos tratamentos pertence ao vocabulário', async () => {
    const dados = await carregarRepositorio();
    const campos = [
      'expressaoAliquota',
      'expressaoAliquotaEfetiva',
      'expressaoBaseCalculo',
      'expressaoTributoCalculado',
      'expressaoTributoDevido',
      'expressaoPercentualDiferimento',
      'expressaoValorDiferimento',
    ];
    for (let id = 1; id <= 43; id += 1) {
      const tratamento = dados.buscarTratamentoTributario(id);
      for (const campo of campos.filter((c) => expressaoPreenchida(tratamento[c]))) {
        for (const nome of nomesDe(tratamento[campo])) {
          assert.ok(VOCABULARIO.has(nome), `tratamento ${id}, ${campo}: ${nome}`);
        }
      }
    }
  });
});

function nomesDe(expressao) {
  return expressao.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
}

describe('variáveis por estágio de CBS e IBS', () => {
  test('E0 (alíquota): 14 variáveis, sem as que dependem de resultados', () => {
    assert.deepEqual(
      nomes(ESTAGIOS_CBS_IBS.aliquota),
      nomes(['aliquota', 'quantidade', 'percentualReducao', ...CONSTANTES_DE_ZERO, ...MONOFASIA, 'percentualDiferimento']),
    );
  });

  test('E1 (alíquota efetiva): acrescenta pRedutorCompraGov', () => {
    const e1 = new Set(ESTAGIOS_CBS_IBS.aliquotaEfetiva);
    assert.equal(e1.size, 15);
    assert.ok(e1.has('pRedutorCompraGov'));
    assert.ok(!e1.has('aliquotaEfetiva'));
    assert.ok(!e1.has('baseCalculoInformada'));
  });

  test('E2 (base): traz o imposto seletivo e a alíquota efetiva, sem pRedutorCompraGov', () => {
    const e2 = new Set(ESTAGIOS_CBS_IBS.baseCalculo);
    assert.equal(e2.size, 18);
    for (const nome of ['aliquotaEfetiva', 'baseCalculoInformada', 'impostoSeletivoInformado', 'impostoSeletivoCalculado']) {
      assert.ok(e2.has(nome), nome);
    }
    assert.ok(!e2.has('pRedutorCompraGov'));
    assert.ok(!e2.has('baseCalculo'));
  });

  test('E3 e E4 acrescentam baseCalculo e tributoCalculado', () => {
    assert.equal(ESTAGIOS_CBS_IBS.tributoCalculado.length, 19);
    assert.ok(ESTAGIOS_CBS_IBS.tributoCalculado.includes('baseCalculo'));
    assert.ok(!ESTAGIOS_CBS_IBS.tributoCalculado.includes('tributoCalculado'));
    assert.equal(ESTAGIOS_CBS_IBS.tributoDevido.length, 20);
    assert.ok(ESTAGIOS_CBS_IBS.tributoDevido.includes('tributoCalculado'));
  });

  test('E5 e E6 não têm as variáveis da monofasia; só E6 tem percentualDiferimento', () => {
    assert.equal(ESTAGIOS_CBS_IBS.percentualDiferimento.length, 15);
    assert.equal(ESTAGIOS_CBS_IBS.valorDiferimento.length, 16);
    for (const nome of MONOFASIA) {
      assert.ok(!ESTAGIOS_CBS_IBS.percentualDiferimento.includes(nome), nome);
      assert.ok(!ESTAGIOS_CBS_IBS.valorDiferimento.includes(nome), nome);
    }
    assert.ok(!ESTAGIOS_CBS_IBS.percentualDiferimento.includes('percentualDiferimento'));
    assert.ok(ESTAGIOS_CBS_IBS.valorDiferimento.includes('percentualDiferimento'));
  });

  test('todo estágio só usa nomes do vocabulário e não repete nomes', () => {
    for (const [estagio, lista] of Object.entries({ ...ESTAGIOS_CBS_IBS, ...ESTAGIOS_IMPOSTO_SELETIVO })) {
      assert.equal(new Set(lista).size, lista.length, `${estagio}: nome repetido`);
      for (const nome of lista) assert.ok(VOCABULARIO.has(nome), `${estagio}: ${nome}`);
    }
  });
});

describe('variáveis por estágio do Imposto Seletivo', () => {
  test('base: 13 variáveis; tributo calculado e devido acrescentam baseCalculo e tributoCalculado', () => {
    assert.equal(ESTAGIOS_IMPOSTO_SELETIVO.baseCalculo.length, 13);
    assert.equal(ESTAGIOS_IMPOSTO_SELETIVO.tributoCalculado.length, 14);
    assert.equal(ESTAGIOS_IMPOSTO_SELETIVO.tributoDevido.length, 15);
  });

  test('não tem pRedutorCompraGov, as variáveis da monofasia nem percentualDiferimento', () => {
    for (const nome of ['pRedutorCompraGov', 'percentualDiferimento', ...MONOFASIA]) {
      for (const estagio of Object.values(ESTAGIOS_IMPOSTO_SELETIVO)) assert.ok(!estagio.includes(nome), nome);
    }
  });
});

describe('montagem do mapa do estágio', () => {
  test('valor nulo ou ausente vira zero', () => {
    const mapa = montarMapaDoEstagio(['quantidade', 'aliquota', 'ajuste'], { quantidade: d('3'), aliquota: null });
    assert.equal(mapa.get('quantidade').paraTexto(), '3');
    assert.equal(mapa.get('aliquota').paraTexto(), '0');
    assert.equal(mapa.get('ajuste').paraTexto(), '0');
  });

  test('variável fora do estágio não entra no mapa, mesmo com valor disponível', () => {
    const mapa = montarMapaDoEstagio(ESTAGIOS_CBS_IBS.aliquota, { baseCalculo: d('10'), aliquota: d('0.1') });
    assert.equal(mapa.has('baseCalculo'), false);
    assert.equal(mapa.size, 14);
  });

  test('expressão que usa variável fora do estágio falha na avaliação', () => {
    assert.throws(
      () => avaliarNoEstagio('baseCalculo*2', ESTAGIOS_CBS_IBS.aliquota, { baseCalculo: d('10') }),
      /Variável não definida: baseCalculo/,
    );
  });

  test('a mesma expressão avalia quando a variável pertence ao estágio', () => {
    const resultado = avaliarNoEstagio('baseCalculo*2', ESTAGIOS_CBS_IBS.tributoCalculado, { baseCalculo: d('10') });
    assert.equal(resultado.paraTexto(), '20.00000000');
  });

  test('expressão só com o nome da variável devolve o valor sem arredondar', () => {
    const resultado = avaliarNoEstagio('aliquota', ESTAGIOS_CBS_IBS.aliquota, { aliquota: d('0.1234567891') });
    assert.equal(resultado.paraTexto(), '0.1234567891');
  });

  test('guardas: expressão nula ou vazia não é preenchida', () => {
    assert.equal(expressaoPreenchida(null), false);
    assert.equal(expressaoPreenchida(''), false);
    assert.equal(expressaoPreenchida('  '), false);
    assert.equal(expressaoPreenchida('0'), true);
  });

  test('expressão nula ou vazia é erro de expressão (CAL-008), com a causa na mensagem', () => {
    assert.throws(() => avaliarNoEstagio(null, ESTAGIOS_CBS_IBS.baseCalculo, {}), { excecao: 'ErroAvaliadorExpressaoAritmeticaException' });
    assert.throws(() => avaliarNoEstagio('', ESTAGIOS_CBS_IBS.baseCalculo, {}), { message: /^Erro na avaliação de expressão aritmética \(Expressão incompleta/ });
  });
});
