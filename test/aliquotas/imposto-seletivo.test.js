import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarResolvedorDoImpostoSeletivo } from '../../src/aliquotas/imposto-seletivo.js';
import { calcularTributosDetalhado, converterOperacao } from '../../src/operacao/index.js';
import { carregarRepositorio } from '../operacao/auxiliares/ambiente.js';
import { capturarErro } from '../operacao/auxiliares/cenarios.js';

const lerJson = (caminho) => JSON.parse(readFileSync(new URL(caminho, import.meta.url), 'utf8'));
const tabela = lerJson('../../dados/imposto-seletivo-automatico.json');
const registros = lerJson('../../dados/reforma/imposto-seletivo/registros.json');
const resolvedor = criarResolvedorDoImpostoSeletivo(tabela);
const dados = await carregarRepositorio();
const aliquota = (ncm, data = '2027-03-01') => resolvedor.resolver({ ncm, data })?.aliquotaAdValorem.paraTextoPlano() ?? null;

describe('tabela automática do Imposto Seletivo', () => {
  test('cada regra reproduz o valor e o prefixo do registro da base de dados', () => {
    for (const regra of tabela.regras) {
      const registro = registros.find((candidato) => candidato.id === regra.registro);
      assert.ok(registro, regra.registro);
      assert.equal(regra.adValorem, registro.valor, regra.registro);
      assert.ok(registro.ncm_prefixos.some((prefixo) => regra.prefixo.startsWith(prefixo)), `${regra.registro}: ${regra.prefixo}`);
      assert.equal(registro.inicio, tabela.inicio, regra.registro);
    }
  });

  test('um mesmo prefixo não aparece em regras e exceções', () => {
    const prefixos = [...tabela.regras, ...tabela.exigem_informacao].map((entrada) => entrada.prefixo);
    assert.equal(new Set(prefixos).size, prefixos.length);
  });
});

describe('resolvedor do Imposto Seletivo', () => {
  test('vale o prefixo mais longo', () => {
    assert.equal(aliquota('22030000'), '4.2');
    assert.equal(aliquota('89033200'), '12.0');
    assert.equal(aliquota('89039900'), '7.8');
    assert.equal(aliquota('22060010'), '8.0');
  });

  test('NCM cuja alíquota depende de outro dado não recebe alíquota automática', () => {
    for (const ncm of ['22060090', '22089000', '22084000', '22042100', '24022000', '87032100', '87042110', '88026000']) {
      assert.equal(aliquota(ncm), null, ncm);
    }
  });

  test('antes do início dos efeitos e sem NCM não há alíquota automática', () => {
    assert.equal(aliquota('22030000', '2027-02-01'), null);
    assert.equal(aliquota('22030000', '2027-02-02'), '4.2');
    assert.equal(resolvedor.resolver({ ncm: null, data: '2027-03-01' }), null);
    assert.equal(aliquota('10011100'), null);
  });
});

describe('cálculo com o Imposto Seletivo automático', () => {
  const operacao = (ncm, data, comGrupo = true, extra = {}) =>
    converterOperacao({
      id: 'x',
      versao: '1',
      dhFatoGerador: `${data}T10:00:00-03:00`,
      municipio: 4314902,
      uf: 'RS',
      itens: [
        {
          numero: 1,
          ncm,
          cst: '000',
          cClassTrib: '000001',
          baseCalculo: '100',
          ...(comGrupo ? { impostoSeletivo: { cst: '000', cClassTrib: '000001', baseCalculo: '100' } } : {}),
          ...extra,
        },
      ],
    });

  test('com o grupo do imposto, a alíquota vem da MP 1.399/2026 e o cálculo é simulado', () => {
    const { resultado, aliquotasAplicadas } = calcularTributosDetalhado(operacao('22030000', '2027-03-01'), { dados });
    assert.equal(resultado.objetos[0].tribCalc.IS.vIS.paraTextoPlano(), '4.20000000');
    assert.equal(resultado.objetos[0].calculoSimulado, true);
    assert.deepEqual(aliquotasAplicadas[0].impostoSeletivo, {
      adValorem: '4.2',
      adRem: null,
      situacao: 'MP_EFEITOS_FUTUROS',
      fundamentacao: 'MP 1.399/2026, Anexo IV: cerveja de malte',
      fonte: tabela.fonte,
    });
  });

  test('a alíquota informada prevalece sobre a automática', () => {
    const entrada = operacao('22030000', '2027-03-01', true, { aliquotasNominais: { impostoSeletivo: { adValorem: '5' } } });
    const { aliquotasAplicadas } = calcularTributosDetalhado(entrada, { dados });
    assert.equal(aliquotasAplicadas[0].impostoSeletivo.adValorem, '5');
    assert.equal(aliquotasAplicadas[0].impostoSeletivo.situacao, 'INFORMADA');
  });

  test('NCM ambíguo continua exigindo a alíquota informada', () => {
    const erro = capturarErro(() => calcularTributosDetalhado(operacao('22060090', '2027-03-01'), { dados }));
    assert.equal(erro.excecao, 'AliquotaImpostoSeletivoNaoInformadaException');
  });

  test('sem o grupo do imposto no item, a alíquota não é aplicada e o grupo continua exigido', () => {
    const erro = capturarErro(() => calcularTributosDetalhado(operacao('22021000', '2027-03-01', false), { dados }));
    assert.equal(erro.excecao, 'ImpostoSeletivoNaoInformadoException');
  });
});
