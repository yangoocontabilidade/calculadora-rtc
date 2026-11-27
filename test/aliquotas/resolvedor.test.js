import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Decimal } from '../../src/numerico/index.js';
import { criarResolvedorDeAliquotas } from '../../src/aliquotas/resolvedor.js';

const tabela = JSON.parse(readFileSync(new URL('../../dados/aliquotas-gerais.json', import.meta.url), 'utf8'));
const local = (data, extra = {}) => ({ data, codigoUf: 43, codigoMunicipio: 4314902, ...extra });
const valores = (resolvidas) => Object.fromEntries(Object.entries(resolvidas).map(([k, v]) => [k, v.valor.paraTextoPlano()]));

describe('tabela de alíquotas gerais', () => {
  test('a divisão do IBS integral reproduz a participação do ICMS e do ISS', () => {
    const { ibs_integral: integral, ibs_divisao: divisao } = tabela.premissas;
    const icms = Decimal.de(divisao.icms_bilhoes);
    const soma = icms.somar(Decimal.de(divisao.iss_bilhoes));
    const estadual = Decimal.de(integral.valor).multiplicar(icms).dividirComEscala(soma, 4);
    assert.equal(estadual.paraTextoPlano(), divisao.estadual);
    assert.equal(Decimal.de(integral.valor).subtrair(estadual).paraTextoPlano(), divisao.municipal);
  });

  test('o IBS projetado de cada ano é a fração da transição aplicada às parcelas integrais', () => {
    const { ibs_divisao: divisao, ibs_transicao: transicao } = tabela.premissas;
    for (const [ano, fracao] of Object.entries(transicao).filter(([chave]) => /^\d{4}$/.test(chave))) {
      const linha = tabela.anos.find((candidata) => candidata.ano === Number(ano));
      const esperado = (parcela) => Decimal.de(parcela).multiplicar(Decimal.de(fracao)).arredondar(4).removerZerosDireita().paraTextoPlano();
      assert.equal(Decimal.de(linha.ibsEstadual.valor).paraTextoPlano(), esperado(divisao.estadual), `estadual ${ano}`);
      assert.equal(Decimal.de(linha.ibsMunicipal.valor).paraTextoPlano(), esperado(divisao.municipal), `municipal ${ano}`);
    }
  });

  test('a CBS projetada é a referência do TCU, reduzida em 0,1 p.p. em 2027 e 2028', () => {
    const { cbs_referencia: referencia, cbs_reducao_2027_2028: reducao } = tabela.premissas;
    for (const linha of tabela.anos.filter((candidata) => candidata.cbs.situacao === 'PROJECAO')) {
      const esperado = linha.ano <= 2028 ? Decimal.de(referencia.valor).subtrair(Decimal.de(reducao.valor)) : Decimal.de(referencia.valor);
      assert.ok(Decimal.de(linha.cbs.valor).igual(esperado), String(linha.ano));
    }
  });

  test('os valores fixados em lei estão marcados como oficiais', () => {
    const oficiais = tabela.anos.flatMap((linha) =>
      ['cbs', 'ibsEstadual', 'ibsMunicipal'].filter((c) => linha[c].situacao === 'OFICIAL').map((c) => `${linha.ano}:${c}`),
    );
    assert.deepEqual(oficiais, ['2026:cbs', '2026:ibsEstadual', '2026:ibsMunicipal', '2027:ibsEstadual', '2027:ibsMunicipal', '2028:ibsEstadual', '2028:ibsMunicipal']);
  });
});

describe('resolvedor de alíquotas', () => {
  const resolvedor = criarResolvedorDeAliquotas(tabela);

  test('antes do primeiro ano da tabela não há alíquota geral', () => {
    assert.equal(resolvedor.resolver(local('2025-12-31')), null);
  });

  test('2027: CBS projetada e IBS oficial', () => {
    const resolvidas = resolvedor.resolver(local('2027-06-15'));
    assert.deepEqual(valores(resolvidas), { cbs: '11.2', ibsEstadual: '0.05', ibsMunicipal: '0.05' });
    assert.equal(resolvidas.cbs.situacao, 'PROJECAO');
    assert.equal(resolvidas.ibsEstadual.situacao, 'OFICIAL');
    assert.match(resolvidas.cbs.fonte, /^https:\/\//);
  });

  test('depois do último ano da tabela valem as alíquotas do último ano', () => {
    assert.deepEqual(valores(resolvedor.resolver(local('2040-01-01'))), valores(resolvedor.resolver(local('2033-01-01'))));
  });

  test('a lei do ente substitui a referência a partir de 2029, por valor ou por variação', () => {
    const proprias = [
      { esfera: 'estadual', codigo: 43, inicio: '2029-01-01', variacao: '0.5', fundamentacao: 'Lei estadual hipotética' },
      { esfera: 'municipal', codigo: 4314902, inicio: '2029-01-01', fim: '2029-12-31', valor: '0.3', fundamentacao: 'Lei municipal hipotética' },
    ];
    const comProprias = criarResolvedorDeAliquotas(tabela, proprias);
    const em2029 = comProprias.resolver(local('2029-06-01'));
    assert.equal(em2029.ibsEstadual.valor.paraTextoPlano(), '2.0853');
    assert.equal(em2029.ibsEstadual.situacao, 'LEI_DO_ENTE');
    assert.equal(em2029.ibsMunicipal.valor.paraTextoPlano(), '0.3');
    assert.equal(comProprias.resolver(local('2030-01-01')).ibsMunicipal.situacao, 'PROJECAO');
    assert.equal(comProprias.resolver(local('2029-06-01', { codigoUf: 35 })).ibsEstadual.situacao, 'PROJECAO');
  });

  test('em 2027 e 2028 a lei do ente não altera o IBS fixado em lei', () => {
    const proprias = [{ esfera: 'estadual', codigo: 43, inicio: '2027-01-01', valor: '9', fundamentacao: 'Lei estadual hipotética' }];
    assert.equal(criarResolvedorDeAliquotas(tabela, proprias).resolver(local('2028-01-01')).ibsEstadual.valor.paraTextoPlano(), '0.05');
  });

  test('alíquota própria malformada é recusada ao criar o resolvedor', () => {
    const base = { esfera: 'estadual', codigo: 43, inicio: '2029-01-01', fundamentacao: 'x' };
    assert.throws(() => criarResolvedorDeAliquotas(tabela, [{ ...base, valor: '1', variacao: '1' }]), /valor ou variacao/);
    assert.throws(() => criarResolvedorDeAliquotas(tabela, [{ ...base, esfera: 'federal', valor: '1' }]), /esfera/);
    assert.throws(() => criarResolvedorDeAliquotas(tabela, [{ ...base, inicio: '2029', valor: '1' }]), /início/);
  });
});
