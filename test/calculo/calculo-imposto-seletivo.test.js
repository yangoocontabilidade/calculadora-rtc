import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal } from '../../src/numerico/index.js';
import { calcularImpostoSeletivo, valorImpostoSeletivo } from '../../src/calculo/index.js';
import { carregarRepositorio } from './auxiliares/item-do-corpus.js';
import { VINCULO_DO_CENARIO, d, item, repositorioDoCenario, texto } from './auxiliares/cenarios.js';

const grupoIs = (sobrescritas = {}) => ({
  cst: '000',
  cClassTrib: '000001',
  baseCalculo: d('200'),
  quantidade: d('1'),
  unidade: 'VN',
  impostoInformado: null,
  ...sobrescritas,
});

const TRATAMENTO_IS = {
  expressaoBaseCalculo: 'baseCalculoInformada',
  expressaoTributoCalculado: 'baseCalculo*aliquotaAdValorem+quantidade*aliquotaAdRem',
  expressaoTributoDevido: 'tributoCalculado',
};

async function calcular(tratamento, { imposto = {}, aliquotas = { aliquotaAdValorem: d('13'), aliquotaAdRem: d('21.3') } } = {}) {
  const dados = await repositorioDoCenario({ tratamento: { ...TRATAMENTO_IS, ...tratamento } });
  return calcularImpostoSeletivo({
    item: item({ impostoSeletivo: grupoIs(imposto) }),
    tratamentoClassificacao: VINCULO_DO_CENARIO,
    aliquotaImpostoSeletivo: aliquotas,
    dados,
  });
}

describe('tratamento com imposto seletivo (ad valorem e ad rem)', () => {
  // Base 200, ad valorem 13% e ad rem 21.30 por unidade, quantidade 1:
  //   aliquotaAdValorem = 13 / 100 = 0.13000000
  //   baseCalculo = 200.00000000; tributoCalculado = 200 * 0.13 + 1 * 21.3 = 26 + 21.3 = 47.30000000
  test('apura a base, o tributo e as alíquotas de saída', async () => {
    const dados = await carregarRepositorio();
    const { saida } = calcularImpostoSeletivo({
      item: item({ impostoSeletivo: grupoIs() }),
      tratamentoClassificacao: { tratamentoId: 1, classificacaoId: 1 },
      aliquotaImpostoSeletivo: { aliquotaAdValorem: d('13'), aliquotaAdRem: d('21.3') },
      dados,
    });
    assert.equal(texto(saida.vBCIS), '200'); // nome isolado na expressão: devolve o valor informado sem arredondar
    assert.equal(texto(saida.vIS), '47.30000000');
    assert.equal(texto(saida.pIS), '13.000000'); // 0.13000000 com a vírgula deslocada
    assert.equal(texto(saida.pISEspec), '21.3');
    assert.equal(texto(saida.adRemIS), '21.3');
    assert.equal(saida.CSTIS, '000');
    assert.equal(saida.cClassTribIS, '000001');
    assert.equal(saida.uTrib, 'VN');
    assert.equal(texto(saida.qTrib), '1');
    assert.equal(saida.memoriaCalculo, null);
  });

  test('só ad valorem: a alíquota ad rem fica nula e vale zero na expressão', async () => {
    // 200 * 0.0527 + 1 * 0 = 10.54
    const dados = await carregarRepositorio();
    const { saida } = calcularImpostoSeletivo({
      item: item({ impostoSeletivo: grupoIs({ unidade: 'UN' }) }),
      tratamentoClassificacao: { tratamentoId: 1, classificacaoId: 1 },
      aliquotaImpostoSeletivo: { aliquotaAdValorem: d('5.27'), aliquotaAdRem: null },
      dados,
    });
    assert.equal(texto(saida.vIS), '10.54000000');
    assert.equal(texto(saida.pIS), '5.270000');
    assert.equal(saida.pISEspec, null);
    assert.equal(saida.adRemIS, null);
  });

  test('só ad rem: pIS fica nulo', async () => {
    // 200 * 0 + 3 * 2.5 = 7.5
    const dados = await carregarRepositorio();
    const { saida } = calcularImpostoSeletivo({
      item: item({ impostoSeletivo: grupoIs({ quantidade: d('3') }) }),
      tratamentoClassificacao: { tratamentoId: 1, classificacaoId: 1 },
      aliquotaImpostoSeletivo: { aliquotaAdValorem: null, aliquotaAdRem: d('2.5') },
      dados,
    });
    assert.equal(texto(saida.vIS), '7.50000000');
    assert.equal(saida.pIS, null);
  });
});

describe('alíquota e alíquota efetiva', () => {
  test('valem zero porque o cálculo delas não é executado', async () => {
    const { saida } = await calcular({
      expressaoBaseCalculo: 'baseCalculoInformada+aliquota+aliquotaEfetiva+impostoSeletivoCalculado+percentualReducao',
      expressaoTributoCalculado: 'baseCalculo',
      expressaoTributoDevido: 'tributoCalculado',
    });
    assert.equal(texto(saida.vBCIS), '200.00000000');
  });

  test('o imposto seletivo calculado vale zero dentro do próprio cálculo', async () => {
    const { saida } = await calcular({
      expressaoBaseCalculo: 'baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado',
      expressaoTributoCalculado: 'baseCalculo',
      expressaoTributoDevido: 'tributoCalculado',
    }, { imposto: { impostoInformado: d('12') } });
    assert.equal(texto(saida.vBCIS), '188.00000000'); // 200 - 12 + 0
  });
});

describe('estágios', () => {
  test('o estágio da base não vê baseCalculo nem tributoCalculado', async () => {
    await assert.rejects(calcular({ expressaoBaseCalculo: 'baseCalculo' }), /Variável não definida: baseCalculo/);
    await assert.rejects(calcular({ expressaoBaseCalculo: 'tributoCalculado' }), /Variável não definida: tributoCalculado/);
  });

  test('variáveis do CBS e do IBS não existem no imposto seletivo', async () => {
    for (const nome of ['pRedutorCompraGov', 'aliquotaAdRemPrincipal', 'aliquotaAdRemSecundaria', 'variacaoPontoPercentual', 'pBio', 'percentualDiferimento']) {
      await assert.rejects(calcular({ expressaoBaseCalculo: nome }), new RegExp(`Variável não definida: ${nome}`));
    }
  });

  test('o estágio do tributo devido vê o tributo calculado', async () => {
    const { saida } = await calcular({ expressaoTributoDevido: 'tributoCalculado/2' });
    assert.equal(texto(saida.vIS), '23.65000000');
  });

  test('expressão vazia ou ausente na base e no tributo calculado é erro de expressão (CAL-008)', async () => {
    await assert.rejects(calcular({ expressaoBaseCalculo: '' }), { excecao: 'ErroAvaliadorExpressaoAritmeticaException' });
    await assert.rejects(calcular({ expressaoTributoCalculado: null }), { excecao: 'ErroAvaliadorExpressaoAritmeticaException' });
  });
});

describe('tributo devido', () => {
  test('sem expressão o imposto fica nulo e o valor usado na base de CBS e IBS é zero', async () => {
    const { saida } = await calcular({ expressaoTributoDevido: ' ' });
    assert.equal(saida.vIS, null);
    assert.equal(valorImpostoSeletivo(saida).paraTexto(), '0');
  });

  test('com expressão, o valor usado na base é o do imposto', async () => {
    const { saida } = await calcular({});
    assert.ok(valorImpostoSeletivo(saida) instanceof Decimal);
    assert.equal(texto(valorImpostoSeletivo(saida)), '47.30000000');
  });

  test('sem saída do imposto seletivo o valor é zero', () => {
    assert.equal(texto(valorImpostoSeletivo(null)), '0');
  });
});

describe('dados brutos para a memória de cálculo', () => {
  test('acompanham o resultado com o tratamento, a quantidade e a unidade', async () => {
    const { dadosDaMemoria } = await calcular({ descricao: 'Imposto Seletivo de teste' });
    assert.equal(dadosDaMemoria.tratamentoTributario.descricao, 'Imposto Seletivo de teste');
    assert.equal(dadosDaMemoria.unidade, 'VN');
    assert.equal(texto(dadosDaMemoria.resultados.tributoCalculado), '47.30000000');
  });
});
