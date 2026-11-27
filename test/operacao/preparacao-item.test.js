import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularBasesPorComponentes,
  calcularTributos,
  calcularTributosDetalhado,
  converterItem,
  normalizarItem,
  possuiComponentes,
  validarBaseCalculoComComponentes,
  validarBaseCalculoLegado,
  validarQuantidadeEUnidade,
} from '../../src/operacao/index.js';
import { carregarRepositorio } from './auxiliares/ambiente.js';
import { ITEM_PADRAO, NOMINAIS_2027, capturarErro, montarOperacao, operacaoComItem } from './auxiliares/cenarios.js';

const dados = await carregarRepositorio();
const calcular = (operacao) => calcularTributos(operacao, { dados });
const erroDe = (operacao) => capturarErro(() => calcular(operacao));
const EM_2027 = { dhFatoGerador: '2027-01-01T00:00:00-03:00' };

describe('normalização do item', () => {
  test('quantidade nula vira 1 e unidade nula vira UN, sem alterar a entrada', () => {
    const entrada = converterItem({ numero: 1, cst: '000', cClassTrib: '000001', baseCalculo: '10' });
    const item = normalizarItem(entrada);
    assert.equal(item.quantidade.paraTexto(), '1');
    assert.equal(item.unidade, 'UN');
    assert.equal(entrada.quantidade, null);
    assert.equal(entrada.unidade, null);
  });

  test('quantidade e unidade informadas são mantidas', () => {
    const item = normalizarItem(converterItem({ quantidade: '2.5', unidade: 'KG' }));
    assert.equal(item.quantidade.paraTexto(), '2.5');
    assert.equal(item.unidade, 'KG');
  });
});

describe('base de cálculo sem componentes', () => {
  const item = (campos) => normalizarItem(converterItem({ cst: '000', cClassTrib: '000001', ...campos }));
  const is = (campos) => ({ cst: '000', cClassTrib: '000001', ...campos });

  test('sem Imposto Seletivo a base é obrigatória', () => {
    assert.equal(capturarErro(() => validarBaseCalculoLegado(item({}))).excecao, 'BaseCalculoNaoInformadaException');
  });

  test('com Imposto Seletivo a base dele é obrigatória', () => {
    const erro = capturarErro(() => validarBaseCalculoLegado(item({ impostoSeletivo: is({}) })));
    assert.equal(erro.excecao, 'ErroGenericoValidacaoException');
    assert.equal(erro.message, 'A base de cálculo do Imposto Seletivo deve ser informada quando o grupo de Imposto Seletivo é informado');
  });

  test('base nula é derivada da base do Imposto Seletivo mais o imposto informado, com escala interna', () => {
    const alvo = item({ impostoSeletivo: is({ baseCalculo: '188', impostoInformado: '12' }) });
    validarBaseCalculoLegado(alvo);
    assert.equal(alvo.baseCalculo.paraTexto(), '200.00000000');
  });

  test('base diferente da soma com o imposto informado é inconsistente', () => {
    const erro = capturarErro(() =>
      validarBaseCalculoLegado(item({ baseCalculo: '200', impostoSeletivo: is({ baseCalculo: '188', impostoInformado: '10' }) })),
    );
    assert.equal(erro.excecao, 'BaseCalculoInconsistenteException');
    assert.equal(
      erro.message,
      'A base de cálculo de CBS e IBS informada 200 difere da soma da base de cálculo do Imposto Seletivo 188 com o Imposto Seletivo informado 10',
    );
  });

  test('sem imposto informado, base menor que a do Imposto Seletivo é rejeitada', () => {
    const erro = capturarErro(() => validarBaseCalculoLegado(item({ baseCalculo: '100', impostoSeletivo: is({ baseCalculo: '188' }) })));
    assert.equal(erro.excecao, 'BaseCalculoMenorBaseCalculoImpostoSeletivoException');
  });
});

describe('base de cálculo por componentes', () => {
  const componentes = (valores) => converterItem({ gComponentesBC: valores }).gComponentesBC;

  test('só valores não nulos contam como componentes informados, inclusive zero', () => {
    assert.equal(possuiComponentes(componentes({})), false);
    assert.equal(possuiComponentes(componentes({ vDesc: '0' })), true);
  });

  test('documento diferente de 55 e 65 é campo inválido', () => {
    const erro = capturarErro(() => calcularBasesPorComponentes(componentes({ vProd: '1' }), 2026, null, null));
    assert.equal(erro.excecao, 'CampoInvalidoException');
    assert.equal(erro.message, 'Tipo de documento deve ser 55 (NF-e) ou 65 (NFC-e)');
  });

  test('somas e subtrações por base, respeitando ano, natureza e modelo', () => {
    const valores = componentes({ vProd: '100', vFrete: '10', vDesc: '5', vPIS: '1', vII: '7', vICMS: '3', vIS: '2' });
    const em2026 = calcularBasesPorComponentes(valores, 2026, 'BEM', 55);
    assert.equal(em2026.baseRG.paraTexto(), '108.00000000');
    assert.equal(em2026.baseIS.paraTexto(), '108.00000000');
    assert.equal(em2026.baseSN.paraTexto(), '105.00000000');
    const em2027 = calcularBasesPorComponentes(valores, 2027, null, 65);
    assert.equal(em2027.baseRG.paraTexto(), '107.00000000');
    assert.equal(em2027.baseIS.paraTexto(), '105.00000000');
  });

  test('a base declarada é conferida contra a calculada', () => {
    const operacao = operacaoComItem({ baseCalculo: '50', gComponentesBC: { vProd: '100' } }, { tpDoc: 55 });
    const erro = erroDe(operacao);
    assert.equal(erro.excecao, 'BaseCalculoComponentesInconsistenteException');
    assert.equal(erro.message, 'A base de cálculo declarada (50) diverge da base calculada a partir dos componentes informados (100.00000000)');
  });

  test('a base calculada negativa é rejeitada', () => {
    const erro = erroDe(operacaoComItem({ baseCalculo: null, gComponentesBC: { vProd: '1', vDesc: '2' } }, { tpDoc: 55 }));
    assert.equal(erro.message, 'A base de cálculo calculada a partir dos componentes é negativa');
  });

  test('com Imposto Seletivo, a base de CBS e IBS também vem dos componentes', () => {
    const operacao = operacaoComItem(
      {
        baseCalculo: null,
        gComponentesBC: { vProd: '100', vFrete: '10' },
        impostoSeletivo: { cst: '000', cClassTrib: '000001', baseCalculo: null },
      },
      { tpDoc: 55 },
    );
    const item = operacao.itens[0];
    validarBaseCalculoComComponentes(operacao, item);
    assert.equal(item.baseCalculo.paraTexto(), '110.00000000');
    assert.equal(item.impostoSeletivo.baseCalculo.paraTexto(), '110.00000000');
  });

  test('sem base declarada, a calculada é usada no cálculo', () => {
    const operacao = operacaoComItem({ baseCalculo: null, gComponentesBC: { vProd: '100', vFrete: '10', vDesc: '5', vPIS: '1' } }, { tpDoc: 55 });
    assert.equal(calcular(operacao).objetos[0].tribCalc.IBSCBS.gIBSCBS.vBC.paraTexto(), '104.00000000');
  });
});

describe('validações do item na ordem do original', () => {
  test('NCM e NBS simultâneos', () => {
    assert.equal(erroDe(operacaoComItem({ nbs: '101011100' })).excecao, 'NcmNbsSimultaneasException');
  });

  test('NCM inexistente', () => {
    assert.equal(erroDe(operacaoComItem({ ncm: '99999999' })).message, 'NCM de código 99999999 não encontrada para a data 2026-01-01');
  });

  test('a base é validada antes do NCM', () => {
    assert.equal(erroDe(operacaoComItem({ ncm: '99999999', baseCalculo: null })).excecao, 'BaseCalculoNaoInformadaException');
  });

  test('CST inexistente para CBS e IBS', () => {
    assert.equal(erroDe(operacaoComItem({ cst: '999' })).excecao, 'SituacaoTributariaNaoEncontradaException');
  });

  test('alíquotas nominais proibidas até 2026', () => {
    assert.equal(erroDe(operacaoComItem({ aliquotasNominais: { cbs: '1' } })).excecao, 'AliquotasNominaisInformadasIndevidamenteException');
  });

  test('a partir de 2027, sem alíquotas nominais, usa as alíquotas gerais da calculadora', () => {
    const { resultado, aliquotasAplicadas } = calcularTributosDetalhado(operacaoComItem({ ncm: null }, EM_2027), { dados });
    const aplicadas = aliquotasAplicadas[0];
    assert.equal(aplicadas.cbs.valor, '11.2');
    assert.equal(aplicadas.cbs.situacao, 'PROJECAO');
    assert.equal(aplicadas.ibsEstadual.valor, '0.05');
    assert.equal(aplicadas.ibsEstadual.situacao, 'OFICIAL');
    assert.equal(resultado.objetos[0].calculoSimulado, true);
    assert.equal(resultado.objetos[0].tribCalc.IBSCBS.gIBSCBS.gCBS.vCBS.paraTexto(), '22.40000000');
  });

  test('a alíquota informada prevalece sobre a geral e é identificada como informada', () => {
    const operacao = operacaoComItem({ ncm: null, aliquotasNominais: { cbs: '10' } }, EM_2027);
    const aplicadas = calcularTributosDetalhado(operacao, { dados }).aliquotasAplicadas[0];
    assert.equal(aplicadas.cbs.valor, '10');
    assert.equal(aplicadas.cbs.situacao, 'INFORMADA');
    assert.equal(aplicadas.ibsMunicipal.situacao, 'OFICIAL');
  });

  test('sem a tabela de alíquotas gerais, as nominais voltam a ser exigidas a partir de 2027', () => {
    const semTabela = { ...dados, resolverAliquotasGerais: () => null };
    const erro = capturarErro(() => calcularTributos(operacaoComItem({ ncm: null }, EM_2027), { dados: semTabela }));
    assert.equal(erro.excecao, 'AliquotasNominaisNaoInformadasException');
  });

  test('CST sem grupo IBS/CBS dispensa as alíquotas nominais em 2027', () => {
    const resultado = calcular(operacaoComItem({ ncm: null, cst: '410', cClassTrib: '410001' }, EM_2027));
    assert.equal(resultado.objetos[0].tribCalc.IBSCBS.gIBSCBS, null);
  });

  test('cClassTrib de outro CST, com NCM informado', () => {
    assert.equal(
      erroDe(operacaoComItem({ cst: '200' })).message,
      'Classificação tributária (cClassTrib) de código 000001 não está vinculada à situação tributária (CST) de código 200 (CBS e IBS)',
    );
  });

  test('suspensão exige a tributação regular', () => {
    assert.equal(
      erroDe(operacaoComItem({ cst: '550', cClassTrib: '550001' })).message,
      'Dados da tributação regular devem ser informados para cClassTrib 550001 e CST 550',
    );
  });

  test('a partir de 2027 o NCM com incidência exige o grupo do Imposto Seletivo', () => {
    assert.equal(
      erroDe(operacaoComItem({ aliquotasNominais: NOMINAIS_2027 }, EM_2027)).message,
      'Dados do Imposto Seletivo devem ser informados para NCM 24021000 e data 2027-01-01',
    );
  });

  test('alíquota ad rem exige quantidade do Imposto Seletivo maior que zero', () => {
    const item = {
      quantidade: '200',
      unidade: 'VN',
      impostoSeletivo: { cst: '000', cClassTrib: '000001', baseCalculo: '200', quantidade: '0', unidade: 'VN', impostoInformado: '0' },
      aliquotasNominais: { ...NOMINAIS_2027, impostoSeletivo: { adValorem: '13', adRem: '21.3' } },
    };
    assert.equal(
      erroDe(operacaoComItem(item, EM_2027)).message,
      'A quantidade do Imposto Seletivo deve ser maior do que zero para alíquota ad rem',
    );
  });

  test('quantidade do item não positiva é criticada em todo item', () => {
    const item = normalizarItem(converterItem({ quantidade: '0', impostoSeletivo: { quantidade: '1', unidade: 'UN' } }));
    const erro = capturarErro(() => validarQuantidadeEUnidade(item, { aliquotaAdRem: null }));
    assert.equal(erro.message, 'A quantidade do item deve ser maior do que zero');
    assert.equal(erroDe(operacaoComItem({ quantidade: '0' })).message, 'A quantidade do item deve ser maior do que zero');
    assert.equal(erroDe(operacaoComItem({ quantidade: '-1' })).excecao, 'ErroGenericoValidacaoException');
  });

  test('classificação de outro CST é recusada mesmo sem NCM e NBS', () => {
    const erro = erroDe(operacaoComItem({ ncm: null, cst: '200' }));
    assert.equal(erro.excecao, 'ClassificacaoTributariaNaoVinculadaSituacaoTributariaException');
  });

  test('itens com o mesmo número são recusados', () => {
    const operacao = montarOperacao([{ ...ITEM_PADRAO }, { ...ITEM_PADRAO }]);
    const erro = erroDe(operacao);
    assert.equal(erro.excecao, 'ErroGenericoValidacaoException');
    assert.equal(erro.message, 'Número de item repetido: 1');
  });
});

describe('documento fiscal da operação', () => {
  test('tpDoc inexistente interrompe a operação', () => {
    assert.equal(erroDe(operacaoComItem({}, { tpDoc: 1 })).excecao, 'TipoDfeNaoEncontradoException');
  });

  test('tpDoc sem tratamento na calculadora', () => {
    assert.equal(
      erroDe(operacaoComItem({}, { tpDoc: 77 })).message,
      'Tipo de documento fiscal (tpDoc) de código 77 (NFe ABI) não possui tratamento implementado na Calculadora',
    );
  });

  test('NF-e com o vínculo da classificação calcula normalmente', () => {
    assert.equal(calcular(operacaoComItem({}, { tpDoc: 55 })).objetos.length, 1);
  });
});
