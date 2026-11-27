import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Decimal } from '../../src/numerico/index.js';
import { criarResolvedorDeAliquotaFixa } from '../../src/aliquotas/aliquota-fixa.js';
import { criarResolvedorDeAliquotas } from '../../src/aliquotas/resolvedor.js';
import { calcularTributos, converterOperacao } from '../../src/operacao/index.js';
import { carregarRepositorio } from '../operacao/auxiliares/ambiente.js';
import { capturarErro } from '../operacao/auxiliares/cenarios.js';

const lerJson = (caminho) => JSON.parse(readFileSync(new URL(caminho, import.meta.url), 'utf8'));
const gerais = criarResolvedorDeAliquotas(lerJson('../../dados/aliquotas-gerais.json'));
const fixa = criarResolvedorDeAliquotaFixa(lerJson('../../dados/regimes-aliquota-fixa.json'));
const dados = await carregarRepositorio();
const local = (data) => ({ data, codigoUf: 43, codigoMunicipio: 4314902 });
const parcelas = (codigo, data) =>
  ['cbs', 'ibsEstadual', 'ibsMunicipal'].map((componente) => fixa.resolver(codigo, componente, gerais.referencias(local(data))));

describe('referências para a distribuição', () => {
  test('em 2027 e 2028 a CBS de referência não tem a redução de 0,1 ponto', () => {
    assert.equal(gerais.referencias(local('2027-05-01')).cbs.valor.paraTextoPlano(), '11.3');
    assert.equal(gerais.resolver(local('2027-05-01')).cbs.valor.paraTextoPlano(), '11.2');
    assert.equal(gerais.referencias(local('2029-05-01')).cbs.valor.paraTextoPlano(), '11.3');
  });
});

describe('regimes de alíquota fixa', () => {
  test('as parcelas somam o montante fixado em lei', () => {
    for (const [codigo, total] of [['221002', '2.08'], ['221003', '0.53'], ['221004', '3.65']]) {
      for (const data of ['2026-03-01', '2027-03-01', '2031-03-01', '2040-03-01']) {
        const soma = Decimal.somar(parcelas(codigo, data).map((parcela) => parcela.valor));
        assert.ok(soma.arredondar(6).igual(Decimal.de(total)), `${codigo} ${data}: ${soma.paraTextoPlano()}`);
      }
    }
  });

  test('a distribuição segue a proporção das referências', () => {
    // 2026: referências 0,9, 0,1 e 0; 2,08% vira 1,872% de CBS e 0,208% de IBS estadual.
    const [cbs, ibsEstadual, ibsMunicipal] = parcelas('221002', '2026-03-01');
    assert.ok(cbs.valor.igual(Decimal.de('1.872')));
    assert.ok(ibsEstadual.valor.igual(Decimal.de('0.208')));
    assert.ok(ibsMunicipal.valor.ehZero());
    assert.equal(cbs.situacao, 'OFICIAL');
    assert.equal(parcelas('221002', '2027-03-01')[0].situacao, 'PROJECAO');
  });

  test('classificação que não é de alíquota fixa não tem parcela', () => {
    assert.equal(fixa.resolver('000001', 'cbs', gerais.referencias(local('2027-01-01'))), null);
    assert.equal(fixa.ehAliquotaFixa('221002'), true);
  });
});

describe('cálculo dos regimes de alíquota fixa', () => {
  const operacao = (cClassTrib, data) =>
    converterOperacao({
      id: 'x',
      versao: '1',
      dhFatoGerador: `${data}T10:00:00-03:00`,
      municipio: 4314902,
      uf: 'RS',
      itens: [{ numero: 1, cst: cClassTrib.slice(0, 3), cClassTrib, baseCalculo: '1000' }],
    });

  test('incorporação imobiliária: 2,08% da receita, somando CBS e IBS', () => {
    for (const data of ['2026-03-10', '2027-03-10', '2030-03-10']) {
      const grupo = calcularTributos(operacao('221002', data), { dados }).objetos[0].tribCalc.IBSCBS.gIBSCBS;
      const total = grupo.gCBS.vCBS.somar(grupo.gIBSUF.vIBSUF).somar(grupo.gIBSMun.vIBSMun);
      assert.ok(total.igual(Decimal.de('20.8')), `${data}: ${total.paraTextoPlano()}`);
    }
  });

  test('os demais tratamentos com ajuste continuam sem cálculo (CAL-007)', () => {
    const erro = capturarErro(() => calcularTributos(operacao('811001', '2027-03-10'), { dados }));
    assert.equal(erro.excecao, 'ErroFaltaImplementacaoException');
  });
});
