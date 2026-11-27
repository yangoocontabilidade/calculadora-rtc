import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal } from '../../../src/numerico/index.js';
import { TRIBUTOS } from '../../../src/calculo/index.js';
import {
  MEMORIA_NAO_ENCONTRADA,
  montarMemoria,
  montarMemoriaCbsIbs,
  montarMemoriaImpostoSeletivo,
  textoDaMemoria,
} from '../../../src/calculo/memoria/index.js';

/*
 * Composição do texto: o modelo da classificação (memória de cálculo da tabela de classificações)
 * tem marcadores `[chave]`; cada um recebe o texto do valor correspondente. Os números saem como
 * no `BigDecimal.toString`: escala preservada e notação científica quando o expoente ajustado é
 * menor que -6 (zero em escala 8 vira `0E-8`).
 */

const d = (texto) => Decimal.de(texto);
const DATA = '2027-01-01';
const VINCULO = Object.freeze({ tratamentoId: 7, classificacaoId: 70 });

/** Um modelo com todos os marcadores da CBS e do IBS, para expor cada valor no texto. */
const MODELO_COMPLETO = [
  'norma=[norma]',
  'tratamento=[tratamento]',
  'base=[base_calculo]',
  'adValorem=[aliquota_ad_valorem]',
  'adRem=[aliquota_ad_rem]',
  'qtd=[quantidade]',
  'un=[unidade]',
  'red=[percentual_reducao]',
  'pDif=[percentual_diferimento]',
  'vDif=[valor_diferimento]',
  'pDes=[aliquota_desoneracao]',
  'vDes=[montante_desoneracao]',
].join('|');

function dadosFalsos({ modelo = MODELO_COMPLETO, norma = 'Art. 1', descricao = 'Tributação integral' } = {}) {
  const consultas = [];
  return {
    consultas,
    buscarFundamentacaoClassificacao(idClassificacao, data) {
      consultas.push(['fundamentacao', idClassificacao, data]);
      return { textoCurto: norma, memoriaCalculo: modelo };
    },
    buscarTratamentoTributario(id) {
      consultas.push(['tratamento', id]);
      return { descricao };
    },
  };
}

function saidaCbsIbs(sobrescritas = {}) {
  return {
    aliquota: d('26.500000'),
    baseCalculo: d('100.00000000'),
    grupoReducao: null,
    grupoDiferimento: null,
    grupoMonofasia: { tributoMonofasico: null, tributoSujeitoRetencao: null, tributoRetido: null, tributoDiferido: null },
    ...sobrescritas,
  };
}

const resultadoCbsIbs = (saida, quantidade = d('1'), unidade = 'UN') => ({ saida, dadosDaMemoria: { quantidade, unidade } });

const memoriaCbsIbs = (saida, opcoes = {}) =>
  montarMemoriaCbsIbs({
    vinculo: VINCULO,
    resultado: resultadoCbsIbs(saida, opcoes.quantidade, opcoes.unidade),
    data: DATA,
    dados: opcoes.dados ?? dadosFalsos(),
  });

const valorNoTexto = (texto, chave) => texto.split('|').find((parte) => parte.startsWith(`${chave}=`)).slice(chave.length + 1);

describe('memória de CBS e IBS: valores', () => {
  test('escalas da saída: base em escala 8 e alíquota em escala 6', () => {
    const texto = memoriaCbsIbs(saidaCbsIbs());
    assert.equal(valorNoTexto(texto, 'base'), '100.00000000');
    assert.equal(valorNoTexto(texto, 'adValorem'), '26.500000');
  });

  test('base zero em escala 8 aparece como 0E-8, e valores pequenos em notação científica', () => {
    assert.equal(valorNoTexto(memoriaCbsIbs(saidaCbsIbs({ baseCalculo: d('0.00000000') })), 'base'), '0E-8');
    assert.equal(valorNoTexto(memoriaCbsIbs(saidaCbsIbs({ baseCalculo: d('0.00000001') })), 'base'), '1E-8');
    assert.equal(valorNoTexto(memoriaCbsIbs(saidaCbsIbs({ aliquota: d('0.000000') })), 'adValorem'), '0.000000');
  });

  test('quantidade com a escala da entrada e unidade como informada', () => {
    const inteira = memoriaCbsIbs(saidaCbsIbs(), { quantidade: d('7720'), unidade: 'LT' });
    const fracionada = memoriaCbsIbs(saidaCbsIbs(), { quantidade: d('7720.0000'), unidade: 'LT' });
    assert.equal(valorNoTexto(inteira, 'qtd'), '7720');
    assert.equal(valorNoTexto(fracionada, 'qtd'), '7720.0000');
    assert.equal(valorNoTexto(inteira, 'un'), 'LT');
  });

  test('ausências numéricas viram 0; unidade, norma e tratamento ausentes viram vazio', () => {
    const saida = saidaCbsIbs({ aliquota: null, baseCalculo: null, grupoMonofasia: null });
    const texto = montarMemoriaCbsIbs({
      vinculo: VINCULO,
      resultado: resultadoCbsIbs(saida, null, null),
      data: DATA,
      dados: dadosFalsos({ norma: null, descricao: null }),
    });
    assert.equal(
      texto,
      'norma=|tratamento=|base=0|adValorem=0|adRem=0|qtd=0|un=|red=0|pDif=0|vDif=0|pDes=0|vDes=0',
    );
  });

  test('percentual de redução vem do grupo de redução', () => {
    const saida = saidaCbsIbs({ grupoReducao: { pRedAliq: d('60.000000'), pAliqEfet: d('10.600000') } });
    assert.equal(valorNoTexto(memoriaCbsIbs(saida), 'red'), '60.000000');
  });

  test('alíquota ad rem vem só da etapa monofásica padrão', () => {
    const etapa = { quantidade: d('7720'), aliquotaAdRem: d('1.1200'), valor: d('8646.40') };
    const padrao = saidaCbsIbs({ grupoMonofasia: { tributoMonofasico: etapa, tributoRetido: null } });
    const soRetido = saidaCbsIbs({ grupoMonofasia: { tributoMonofasico: null, tributoRetido: etapa } });
    assert.equal(valorNoTexto(memoriaCbsIbs(padrao), 'adRem'), '1.1200');
    assert.equal(valorNoTexto(memoriaCbsIbs(soRetido), 'adRem'), '0');
  });

  test('diferimento exibido só com percentual e valor presentes', () => {
    const completo = saidaCbsIbs({ grupoDiferimento: { pDif: d('100.000000'), vDif: d('26.50000000') } });
    const semValor = saidaCbsIbs({ grupoDiferimento: { pDif: d('100.000000'), vDif: null } });
    const textoCompleto = memoriaCbsIbs(completo);
    assert.equal(valorNoTexto(textoCompleto, 'pDif'), '100.000000');
    assert.equal(valorNoTexto(textoCompleto, 'vDif'), '26.50000000');
    assert.equal(valorNoTexto(memoriaCbsIbs(semValor), 'pDif'), '0');
    assert.equal(valorNoTexto(memoriaCbsIbs(semValor), 'vDif'), '0');
  });

  test('desoneração não é apurada e sai sempre 0', () => {
    const texto = memoriaCbsIbs(saidaCbsIbs());
    assert.equal(valorNoTexto(texto, 'pDes'), '0');
    assert.equal(valorNoTexto(texto, 'vDes'), '0');
  });
});

describe('memória de CBS e IBS: composição com o modelo real', () => {
  test('tributação integral com redução', () => {
    const modelo =
      'Operação de consumo com enquadramento legal em [norma], tributada conforme [tratamento]. ' +
      'A base de cálculo utilizada é de R$ [base_calculo], com alíquota de [aliquota_ad_valorem]%, ' +
      'sendo que esse regime define uma redução de [percentual_reducao]% na alíquota.';
    const saida = saidaCbsIbs({
      aliquota: d('8.400000'),
      baseCalculo: d('0.00000000'),
      grupoReducao: { pRedAliq: d('60.000000'), pAliqEfet: d('3.360000') },
    });
    const texto = memoriaCbsIbs(saida, { dados: dadosFalsos({ modelo, norma: 'Art. 129', descricao: 'Alíquota reduzida em 60%' }) });
    assert.equal(
      texto,
      'Operação de consumo com enquadramento legal em Art. 129, tributada conforme Alíquota reduzida em 60%. ' +
        'A base de cálculo utilizada é de R$ 0E-8, com alíquota de 8.400000%, ' +
        'sendo que esse regime define uma redução de 60.000000% na alíquota.',
    );
  });
});

describe('memória de CBS e IBS: consultas e casos sem texto', () => {
  test('sem resultado (CST sem grupo de IBS e CBS) devolve nulo sem consultar os dados', () => {
    const dados = dadosFalsos();
    assert.equal(montarMemoriaCbsIbs({ vinculo: VINCULO, resultado: null, data: DATA, dados }), null);
    assert.deepEqual(dados.consultas, []);
  });

  test('consulta a fundamentação pela classificação e data do vínculo, depois o tratamento', () => {
    const dados = dadosFalsos();
    memoriaCbsIbs(saidaCbsIbs(), { dados });
    assert.deepEqual(dados.consultas, [['fundamentacao', 70, DATA], ['tratamento', 7]]);
  });

  test('a falha da fundamentação interrompe antes de consultar o tratamento', () => {
    const dados = dadosFalsos();
    dados.buscarFundamentacaoClassificacao = () => {
      throw new Error('FundamentacaoClassificacaoNaoEncontradaException');
    };
    dados.buscarTratamentoTributario = () => assert.fail('não deveria consultar o tratamento');
    assert.throws(() => memoriaCbsIbs(saidaCbsIbs(), { dados }), /FundamentacaoClassificacaoNaoEncontrada/);
  });

  test('modelo nulo, vazio ou só com brancos gera o texto de memória não encontrada', () => {
    for (const modelo of [null, '', '   ', '\t\n']) {
      assert.equal(memoriaCbsIbs(saidaCbsIbs(), { dados: dadosFalsos({ modelo }) }), MEMORIA_NAO_ENCONTRADA);
    }
  });

  test('espaço inquebrável não é branco para o original e o modelo é devolvido como veio', () => {
    const inquebravel = String.fromCharCode(0xa0);
    assert.equal(textoDaMemoria(inquebravel, {}), inquebravel);
  });
});

describe('memória do Imposto Seletivo', () => {
  const MODELO_IS =
    'Operação de consumo sujeita à tributação pelo Imposto Seletivo, com enquadramento legal em [norma], ' +
    'tributada conforme [tratamento]. A base de cálculo utilizada é de R$ [base_calculo], com alíquota ad valorem ' +
    'de [aliquota_ad_valorem]%. A alíquota ad rem é de [aliquota_ad_rem] por [unidade], quantidade [quantidade].';

  const saidaIs = (sobrescritas = {}) => ({ vBCIS: d('200'), pIS: d('13.000000'), pISEspec: d('21.3'), ...sobrescritas });

  const memoriaIs = (saida, quantidade = d('1'), unidade = 'VN', modelo = MODELO_IS) =>
    montarMemoriaImpostoSeletivo({
      vinculo: VINCULO,
      resultado: { saida, dadosDaMemoria: { quantidade, unidade } },
      data: DATA,
      dados: dadosFalsos({ modelo, norma: 'Art. 412, I', descricao: 'Tributação pelo Imposto Seletivo - Com Cálculo' }),
    });

  test('base com a escala da avaliação e ad rem com a escala de origem', () => {
    assert.equal(
      memoriaIs(saidaIs()),
      'Operação de consumo sujeita à tributação pelo Imposto Seletivo, com enquadramento legal em Art. 412, I, ' +
        'tributada conforme Tributação pelo Imposto Seletivo - Com Cálculo. A base de cálculo utilizada é de R$ 200, ' +
        'com alíquota ad valorem de 13.000000%. A alíquota ad rem é de 21.3 por VN, quantidade 1.',
    );
  });

  test('alíquotas, quantidade e unidade ausentes viram texto vazio, não 0', () => {
    const texto = memoriaIs(saidaIs({ pIS: null, pISEspec: null }), null, null);
    assert.match(texto, /ad valorem de %\. A alíquota ad rem é de  por , quantidade \.$/);
  });

  test('marcadores próprios de CBS e IBS ficam vazios', () => {
    const texto = memoriaIs(saidaIs(), d('1'), 'VN', 'red=[percentual_reducao]|des=[aliquota_desoneracao]');
    assert.equal(texto, 'red=|des=');
  });

  test('base zero em escala 8 aparece como 0E-8', () => {
    assert.equal(memoriaIs(saidaIs({ vBCIS: d('0.00000000') }), d('1'), 'VN', '[base_calculo]'), '0E-8');
  });

  test('sem base a montagem falha, como no original', () => {
    assert.throws(() => memoriaIs(saidaIs({ vBCIS: null })), TypeError);
  });

  test('modelo em branco gera o texto de memória não encontrada', () => {
    assert.equal(memoriaIs(saidaIs(), d('1'), 'VN', ' '), MEMORIA_NAO_ENCONTRADA);
  });
});

describe('montarMemoria escolhe a montagem pelo tributo', () => {
  const dados = dadosFalsos({ modelo: '[aliquota_ad_rem]' });

  test('Imposto Seletivo usa a alíquota específica', () => {
    const resultado = { saida: { vBCIS: d('1'), pIS: null, pISEspec: d('2.50') }, dadosDaMemoria: { quantidade: null, unidade: null } };
    assert.equal(montarMemoria({ tributo: TRIBUTOS.IS, vinculo: VINCULO, resultado, data: DATA, dados }), '2.50');
  });

  test('CBS, IBS estadual e IBS municipal usam a saída de CBS e IBS', () => {
    for (const tributo of [TRIBUTOS.CBS, TRIBUTOS.IBS_ESTADUAL, TRIBUTOS.IBS_MUNICIPAL]) {
      const resultado = resultadoCbsIbs(saidaCbsIbs());
      assert.equal(montarMemoria({ tributo, vinculo: VINCULO, resultado, data: DATA, dados }), '0');
      assert.equal(montarMemoria({ tributo, vinculo: VINCULO, resultado: null, data: DATA, dados }), null);
    }
  });
});
