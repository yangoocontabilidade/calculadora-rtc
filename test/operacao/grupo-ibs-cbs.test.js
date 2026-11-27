import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal } from '../../src/numerico/index.js';
import {
  consolidarCompraGovernamental,
  criarTributacaoCompraGovernamental,
  montarGrupoIbsCbs,
  montarIbsCbs,
  montarMonofasia,
  valoresEfetivos,
} from '../../src/operacao/index.js';

const D = (texto) => Decimal.de(texto);
const texto = (valor) => valor.paraTexto();

function saida(campos = {}) {
  return {
    aliquota: D('0.9'),
    baseCalculo: D('100'),
    tributoDevido: D('0.9'),
    grupoReducao: null,
    tributacaoRegular: null,
    compraGovernamental: null,
    grupoDiferimento: null,
    grupoMonofasia: { tributoMonofasico: null, tributoSujeitoRetencao: null, tributoRetido: null, tributoDiferido: null },
    memoriaCalculo: null,
    ...campos,
  };
}

const compra = (campos) => criarTributacaoCompraGovernamental(Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, D(v)])));

function consultas(percentual = '10') {
  const chamadas = [];
  return {
    chamadas,
    buscarPercentualTransferenciaCbs(data) {
      chamadas.push(data);
      return D(percentual);
    },
  };
}

describe('valores efetivos da compra governamental', () => {
  const bruto = () => compra({ pAliqCBS: '8.4', vTribCBS: '16.8', pAliqIBSUF: '0.05', vTribIBSUF: '0.1', pAliqIBSMun: '0.05', vTribIBSMun: '0.1' });

  test('sem ente, nulo', () => {
    assert.equal(valoresEfetivos(bruto(), null, D('10'), '2027-01-01'), null);
  });

  test('antes de 2027, o próprio grupo', () => {
    const grupo = bruto();
    assert.equal(valoresEfetivos(grupo, 2, D('10'), '2026-12-31'), grupo);
  });

  test('União fica com tudo', () => {
    const efetivo = valoresEfetivos(bruto(), 1, D('10'), '2027-01-01');
    assert.deepEqual([efetivo.pAliqCBS, efetivo.vTribCBS, efetivo.pAliqIBSUF, efetivo.vTribIBSMun].map(texto), ['8.50', '17.0', '0', '0']);
  });

  test('Estado e Distrito Federal recebem o IBS municipal e a parte transferida da CBS, sem arredondamento', () => {
    for (const ente of [2, 3]) {
      const efetivo = valoresEfetivos(bruto(), ente, D('10'), '2027-01-01');
      assert.equal(texto(efetivo.pAliqCBS), '7.560000000');
      assert.equal(texto(efetivo.vTribCBS), '15.120000000');
      assert.equal(texto(efetivo.pAliqIBSUF), '0.940000000');
      assert.equal(texto(efetivo.vTribIBSUF), '1.880000000');
      assert.equal(texto(efetivo.pAliqIBSMun), '0');
    }
  });

  test('Município, consórcio e Comitê Gestor recebem o IBS estadual e a parte transferida da CBS', () => {
    for (const ente of [4, 5, 6]) {
      const efetivo = valoresEfetivos(bruto(), ente, D('10'), '2027-01-01');
      assert.equal(texto(efetivo.pAliqIBSMun), '0.940000000');
      assert.equal(texto(efetivo.vTribIBSMun), '1.880000000');
      assert.equal(texto(efetivo.pAliqIBSUF), '0');
    }
  });

  test('a consolidação aceita tributos sem compra governamental, que entram com zero', () => {
    const comCompra = saida({ compraGovernamental: bruto() });
    assert.equal(consolidarCompraGovernamental(saida(), saida(), saida()), null);
    const grupo = consolidarCompraGovernamental(comCompra, saida(), null);
    assert.equal(texto(grupo.vTribCBS), texto(bruto().vTribCBS));
    assert.equal(texto(grupo.vTribIBSUF), '0');
    assert.equal(texto(grupo.pAliqIBSMun), '0');
  });
});

describe('grupo gIBSCBS', () => {
  test('sem tributo calculado não há grupo nem consulta de transferência', () => {
    const dados = consultas();
    assert.equal(montarGrupoIbsCbs({ cbs: null, ibsEstadual: null, ibsMunicipal: null }, { tpEnteGov: null, data: '2026-01-01', dados }), null);
    assert.deepEqual(dados.chamadas, []);
  });

  test('sem compra governamental, a transferência de CBS não é consultada', () => {
    const dados = consultas();
    const grupo = montarGrupoIbsCbs({ cbs: saida(), ibsEstadual: saida(), ibsMunicipal: saida() }, { tpEnteGov: null, data: '2026-01-01', dados });
    assert.deepEqual(dados.chamadas, []);
    assert.equal(texto(grupo.vBC), '100');
    assert.equal(texto(grupo.vIBS), '1.8');
    assert.equal(grupo.gTribCompraGov, null);
    assert.equal(grupo.gTribRegular, null);
  });

  test('vBC é a primeira base presente; vIBS soma zero para o IBS não calculado', () => {
    const grupo = montarGrupoIbsCbs(
      { cbs: null, ibsEstadual: saida({ baseCalculo: D('50') }), ibsMunicipal: null },
      { tpEnteGov: null, data: '2026-01-01', dados: consultas() },
    );
    assert.equal(texto(grupo.vBC), '50');
    assert.equal(texto(grupo.vIBS), '0.9');
    assert.equal(grupo.gIBSMun, null);
    assert.equal(grupo.gCBS, null);
  });

  test('compra governamental sem suspensão: grupo de redução criado com a alíquota efetiva e valor da compra', () => {
    const doTributo = compra({ pAliqCBS: '8.4', vTribCBS: '8.4', pAliqIBSUF: '0.05', vTribIBSUF: '0.05', pAliqIBSMun: '0.05', vTribIBSMun: '0.05' });
    const saidas = { cbs: saida({ compraGovernamental: doTributo }), ibsEstadual: saida({ compraGovernamental: doTributo }), ibsMunicipal: saida({ compraGovernamental: doTributo }) };
    const grupo = montarGrupoIbsCbs(saidas, { tpEnteGov: 1, data: '2027-01-01', dados: consultas() });
    assert.equal(texto(grupo.gCBS.gRed.pRedAliq), '0');
    assert.equal(texto(grupo.gCBS.gRed.pAliqEfet), '8.50');
    assert.equal(texto(grupo.gCBS.vCBS), '8.50');
    assert.equal(texto(grupo.gIBSUF.gRed.pAliqEfet), '0');
    assert.equal(texto(grupo.gIBSUF.vIBSUF), '0');
    assert.equal(texto(grupo.gTribCompraGov.vTribCBS), '8.4');
  });

  test('suspensão com compra governamental: grupo principal e gTribCompraGov zerados, tributação regular com a compra', () => {
    const regular = (aliquota) => ({ cst: '200', cClassTrib: '200032', baseCalculo: D('100'), aliquotaEfetiva: D(aliquota), tributoDevido: D('1') });
    const doTributo = compra({ pAliqCBS: '8.5', vTribCBS: '8.5', pAliqIBSUF: '1.6', vTribIBSUF: '1.6', pAliqIBSMun: '0.25', vTribIBSMun: '0.25' });
    const saidas = {
      cbs: saida({ compraGovernamental: doTributo, tributacaoRegular: regular('8.5') }),
      ibsEstadual: saida({ compraGovernamental: doTributo, tributacaoRegular: regular('1.6') }),
      ibsMunicipal: saida({ compraGovernamental: doTributo, tributacaoRegular: regular('0.25') }),
    };
    const grupo = montarGrupoIbsCbs(saidas, { tpEnteGov: 2, data: '2026-06-01', dados: consultas('0') });
    assert.equal(texto(grupo.gCBS.vCBS), '0');
    assert.equal(texto(grupo.gCBS.gRed.pAliqEfet), '0');
    assert.equal(grupo.gTribRegular.CSTReg, '200');
    assert.equal(texto(grupo.gTribRegular.pAliqEfetRegIBSUF), '1.6');
    assert.equal(texto(grupo.gTribRegular.vTribRegCBS), '8.5');
    assert.equal(texto(grupo.gTribCompraGov.vTribCBS), '0');
    assert.equal(texto(grupo.gTribCompraGov.pAliqIBSMun), '0');
  });

  test('a tributação regular agregada mantém as parcelas dos tributos que a trazem', () => {
    const regular = { cst: '200', cClassTrib: '200032', baseCalculo: D('100'), aliquotaEfetiva: D('1'), tributoDevido: D('1') };
    const grupo = montarGrupoIbsCbs(
      { cbs: saida({ tributacaoRegular: regular }), ibsEstadual: saida({ tributacaoRegular: regular }), ibsMunicipal: null },
      { tpEnteGov: null, data: '2026-01-01', dados: consultas() },
    );
    assert.equal(grupo.gTribRegular.CSTReg, '200');
    assert.equal(texto(grupo.gTribRegular.vTribRegCBS), '1');
    assert.equal(texto(grupo.gTribRegular.vTribRegIBSUF), '1');
    assert.equal(texto(grupo.gTribRegular.vTribRegIBSMun), '0');
  });
});

describe('monofasia', () => {
  const etapa = (valor) => ({ quantidade: D('10'), aliquotaAdRem: D('1.5'), valor: D(valor) });
  const comMonofasia = (grupo) => saida({ grupoMonofasia: { tributoMonofasico: null, tributoSujeitoRetencao: null, tributoRetido: null, tributoDiferido: null, ...grupo } });

  test('sem etapa no IBS estadual o subgrupo não existe, mesmo com a CBS', () => {
    assert.equal(montarMonofasia(comMonofasia({ tributoMonofasico: etapa('15') }), saida()), null);
  });

  test('subgrupo padrão e totais do item com diferimento descontado', () => {
    const cbs = comMonofasia({ tributoMonofasico: etapa('15'), tributoDiferido: { percentualDiferimento: D('100'), valorDiferimento: D('3') } });
    const ibs = comMonofasia({ tributoMonofasico: etapa('5'), tributoDiferido: { percentualDiferimento: D('100'), valorDiferimento: D('1') } });
    const grupo = montarMonofasia(cbs, ibs);
    assert.equal(texto(grupo.gMonoPadrao.vCBSMono), '15');
    assert.equal(texto(grupo.gMonoPadrao.vIBSMono), '5');
    assert.equal(texto(grupo.vTotCBSMonoItem), '12');
    assert.equal(texto(grupo.vTotIBSMonoItem), '4');
    assert.equal(grupo.gMonoReten, null);
  });

  test('com monofasia o grupo gIBSCBS não é montado', () => {
    const ibs = comMonofasia({ tributoMonofasico: etapa('5') });
    const grupo = montarIbsCbs({ cst: '620', cClassTrib: '620001' }, { cbs: ibs, ibsEstadual: ibs, ibsMunicipal: ibs }, { tpEnteGov: null, data: '2026-01-01', dados: consultas() });
    assert.equal(grupo.gIBSCBS, null);
    assert.notEqual(grupo.gIBSCBSMono, null);
    assert.equal(grupo.CST, '620');
  });
});
