import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarResolvedorDaMonofasia } from '../../src/aliquotas/monofasia.js';
import { calcularOperacao, converterOperacao } from '../../src/operacao/index.js';
import { carregarRepositorio } from '../operacao/auxiliares/ambiente.js';
import { capturarErro } from '../operacao/auxiliares/cenarios.js';

const tabela = JSON.parse(readFileSync(new URL('../../dados/monofasia-combustiveis.json', import.meta.url), 'utf8'));
const monofasia = criarResolvedorDaMonofasia(tabela);
const dados = await carregarRepositorio();

const texto = (valor) => valor.paraTextoPlano();

function calcular(data, cClassTrib, combustivel, item = {}) {
  const operacao = converterOperacao({
    id: 'x',
    versao: '1',
    dhFatoGerador: `${data}T10:00:00-03:00`,
    municipio: 4314902,
    uf: 'RS',
    itens: [{ numero: 1, ncm: '27101259', cst: '620', cClassTrib, baseCalculo: '6000', quantidade: '1000', unidade: 'L', combustivel, ...item }],
  });
  const calculo = calcularOperacao(operacao, { dados });
  return {
    grupo: calculo.resultado.objetos[0].tribCalc.IBSCBS.gIBSCBSMono,
    aplicadas: calculo.aliquotasAplicadas[0],
    simulado: calculo.resultado.objetos[0].calculoSimulado,
    aviso: calculo.avisoDadosSimulados,
  };
}

describe('alíquotas ad rem da CBS (Portaria MF 3.074/2026)', () => {
  test('valem a partir de 8 de janeiro de 2027, o 91º dia após a publicação', () => {
    assert.equal(monofasia.cbsAdRem('GASOLINA', '2027-01-07'), null);
    assert.equal(texto(monofasia.cbsAdRem('GASOLINA', '2027-01-08').valor), '0.7925');
    assert.equal(monofasia.cbsAdRem('GASOLINA', '2027-01-08').situacao, 'OFICIAL');
  });

  test('os oito combustíveis do anexo, com a unidade de cada um', () => {
    const esperadas = {
      GASOLINA: ['0.7925', 'L'],
      EAC: ['0.1922', 'L'],
      DIESEL: ['0.3515', 'L'],
      BIODIESEL: ['0.1480', 'L'],
      GLP: ['0.1677', 'KG'],
      EHC: ['0.1922', 'L'],
      QAV: ['0.0712', 'L'],
      OLEO_COMBUSTIVEL: ['0.3403', 'KG'],
    };
    assert.deepEqual(monofasia.codigos().sort(), Object.keys(esperadas).sort());
    for (const [codigo, [valor, unidade]] of Object.entries(esperadas)) {
      assert.equal(texto(monofasia.cbsAdRem(codigo, '2027-06-01').valor), valor, codigo);
      assert.equal(monofasia.combustivel(codigo).unidade, unidade, codigo);
    }
  });

  test('o IBS incide sobre o valor da operação só em 2027 e 2028', () => {
    assert.equal(monofasia.ibsSobreOValor('2026-12-31'), null);
    assert.notEqual(monofasia.ibsSobreOValor('2027-01-01'), null);
    assert.notEqual(monofasia.ibsSobreOValor('2028-12-31'), null);
    assert.equal(monofasia.ibsSobreOValor('2029-01-01'), null);
    assert.deepEqual(monofasia.periodoDoIbsSobreOValor(), { inicio: '2027-01-01', fim: '2028-12-31' });
  });
});

describe('cálculo da monofasia', () => {
  test('620001 em 2027: CBS ad rem da portaria e IBS de 0,10% sobre o valor da operação', () => {
    // CBS = 1000 L * 0,7925 = 792,50; IBS = 6000 * (0,05% + 0,05%) = 6,00
    const { grupo, aplicadas, simulado, aviso } = calcular('2027-03-10', '620001', { codigo: 'GASOLINA' });
    assert.equal(texto(grupo.gMonoPadrao.qBCMono), '1000');
    assert.equal(texto(grupo.gMonoPadrao.adRemCBS), '0.7925');
    assert.equal(texto(grupo.gMonoPadrao.vCBSMono), '792.50000000');
    assert.equal(texto(grupo.gMonoPadrao.vIBSMono), '6.00000000');
    assert.equal(texto(grupo.vTotCBSMonoItem), '792.50000000');
    assert.equal(aplicadas.cbs, null);
    assert.equal(aplicadas.monofasia.cbs.situacao, 'OFICIAL');
    assert.equal(aplicadas.monofasia.ibs.adValorem, '0.10');
    assert.equal(simulado, false);
    assert.equal(aviso, 1);
  });

  test('620002: retenção da CBS do EAC pela mistura informada', () => {
    // volume de EAC = 1000 * 0,3 / 0,7 = 428,57142857; CBS retida = 428,57142857 * 0,1922 = 82,37142857
    const { grupo } = calcular('2027-03-10', '620002', { codigo: 'GASOLINA', percentualBiocombustivel: '30' });
    assert.equal(texto(grupo.gMonoReten.qBCMonoReten), '428.57142857');
    assert.equal(texto(grupo.gMonoReten.adRemCBSReten), '0.1922');
    assert.equal(texto(grupo.gMonoReten.vCBSMonoReten), '82.37142857');
    assert.equal(texto(grupo.gMonoReten.vIBSMonoReten), '0');
  });

  test('620002 exige o percentual de biocombustível da mistura', () => {
    const erro = capturarErro(() => calcular('2027-03-10', '620002', { codigo: 'GASOLINA' }));
    assert.match(erro.message, /percentualBiocombustivel/);
  });

  test('620003: diferimento integral sem total negativo', () => {
    const { grupo } = calcular('2027-03-10', '620003', { codigo: 'EAC' });
    assert.equal(texto(grupo.gMonoDif.pDifCBS), '100.000000');
    assert.equal(texto(grupo.gMonoDif.vCBSMonoDif), '192.20000000');
    assert.equal(texto(grupo.vTotCBSMonoItem), '0');
  });

  test('a partir de 2029 o IBS ad rem é exigido na entrada', () => {
    const erro = capturarErro(() => calcular('2029-03-10', '620001', { codigo: 'DIESEL' }));
    assert.match(erro.message, /adRemIbs/);
    const { grupo, aplicadas, simulado, aviso } = calcular('2029-03-10', '620001', { codigo: 'DIESEL', adRemIbs: '0.5' });
    assert.equal(texto(grupo.gMonoPadrao.vCBSMono), '351.50000000');
    assert.equal(texto(grupo.gMonoPadrao.vIBSMono), '500.00000000');
    assert.equal(aplicadas.monofasia.ibs.situacao, 'INFORMADA');
    assert.equal(simulado, true);
    assert.equal(aviso, 6);
  });

  test('a alíquota informada prevalece sobre a da portaria', () => {
    const { grupo, aplicadas } = calcular('2027-03-10', '620001', { codigo: 'BIODIESEL', adRemCbs: '0.05' });
    assert.equal(texto(grupo.gMonoPadrao.vCBSMono), '50.00000000');
    assert.equal(aplicadas.monofasia.cbs.situacao, 'INFORMADA');
    assert.match(aplicadas.monofasia.ressalva, /agricultura familiar/);
  });

  test('em 2027 e 2028 o IBS ad rem informado é recusado', () => {
    const erro = capturarErro(() => calcular('2027-03-10', '620001', { codigo: 'GASOLINA', adRemIbs: '0.5' }));
    assert.match(erro.message, /valor da operação/);
  });

  test('antes dos efeitos da portaria a CBS deve ser informada', () => {
    const erro = capturarErro(() => calcular('2027-01-05', '620001', { codigo: 'GASOLINA' }));
    assert.match(erro.message, /adRemCbs/);
  });

  test('sem o grupo combustivel ou com código desconhecido o item é recusado', () => {
    assert.match(capturarErro(() => calcular('2027-03-10', '620001', undefined)).message, /grupo combustivel/);
    assert.match(capturarErro(() => calcular('2027-03-10', '620001', { codigo: 'XYZ' })).message, /Combustível desconhecido/);
    assert.match(capturarErro(() => calcular('2027-03-10', '620001', { codigo: 'toString' })).message, /Combustível desconhecido/);
  });

  test('a unidade do item deve ser a do combustível', () => {
    assert.match(capturarErro(() => calcular('2027-03-10', '620001', { codigo: 'GASOLINA' }, { unidade: 'UN' })).message, /em L/);
    assert.match(capturarErro(() => calcular('2027-03-10', '620001', { codigo: 'GLP' })).message, /em KG/);
    assert.doesNotThrow(() => calcular('2027-03-10', '620001', { codigo: 'GASOLINA' }, { unidade: 'l' }));
  });

  test('em 2026 o IBS ad rem é exigido sem citar outro ano', () => {
    const erro = capturarErro(() => calcular('2026-06-01', '620001', { codigo: 'GASOLINA', adRemCbs: '0.10' }));
    assert.match(erro.message, /fixada para 2026-06-01/);
  });

  test('compra governamental com combustível é recusada', () => {
    const erro = capturarErro(() =>
      calcularOperacao(
        converterOperacao({
          id: 'x',
          versao: '1',
          dhFatoGerador: '2027-03-10T10:00:00-03:00',
          municipio: 4314902,
          uf: 'RS',
          gCompraGov: { tpEnteGov: 1, tpOperGov: 1 },
          itens: [{ numero: 1, ncm: '27101259', cst: '620', cClassTrib: '620001', baseCalculo: '6000', quantidade: '1000', unidade: 'L', combustivel: { codigo: 'GASOLINA' } }],
        }),
        { dados },
      ),
    );
    assert.match(erro.message, /Compra governamental/);
  });
});
