import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal, ErroSerializacao } from '../../src/numerico/index.js';
import {
  GRUPOS,
  resultadoParaJson,
  serializarResultado,
  serializarResultadoComObservabilidade,
} from '../../src/contrato/index.js';
import { calcularTributos, lerOperacaoJson } from '../../src/operacao/index.js';
import { carregarRepositorio, lerArquivoOficial, oficialDisponivel } from '../operacao/auxiliares/ambiente.js';

const d = (texto) => Decimal.de(texto);

function resultadoCom(tribCalc, extras = {}) {
  return { oper: null, objetos: [{ nObj: 1, tribCalc, calculoSimulado: false, ...extras }], total: null };
}

describe('serialização por campo', () => {
  test('cada campo usa o formato da sua classe, não do nome', () => {
    const json = serializarResultado(
      resultadoCom({
        IS: {
          CSTIS: '000',
          cClassTribIS: '000001',
          vBCIS: d('804.365'),
          pIS: d('0.20800000'),
          uTrib: 'KG',
          qTrib: d('1000.0000'),
          vIS: d('0.00000000'),
        },
        IBSCBS: null,
      }),
    );
    assert.deepEqual(json.objetos[0].tribCalc.IS, {
      CSTIS: '000',
      cClassTribIS: '000001',
      vBCIS: '804.36',
      pIS: '0.208',
      uTrib: 'KG',
      qTrib: '1000',
      vIS: '0.00',
    });
  });

  test('a ordem dos campos segue a declaração do grupo, não a do objeto', () => {
    const json = resultadoParaJson(
      resultadoCom({ IBSCBS: { gIBSCBS: null, cClassTrib: '000001', CST: '000' }, IS: null }),
    );
    assert.equal(json, '{"objetos":[{"nObj":1,"tribCalc":{"IBSCBS":{"CST":"000","cClassTrib":"000001"}},"calculoSimulado":false}]}');
  });

  test('campos nulos são omitidos e o booleano é sempre escrito', () => {
    const json = serializarResultado({ oper: null, objetos: [{ nObj: 3, tribCalc: null }], total: undefined });
    assert.deepEqual(json, { objetos: [{ nObj: 3, calculoSimulado: false }] });
  });

  test('o código do ente e da operação governamental sai como inteiro', () => {
    const json = serializarResultado({
      oper: { gCompraGov: { tpEnteGov: 1, pRedutor: d('0.0'), tpOperGov: 2 } },
      objetos: [],
      total: null,
    });
    assert.deepEqual(json.oper, { gCompraGov: { tpEnteGov: 1, pRedutor: '0.00', tpOperGov: 2 } });
  });

  test('valor negativo é rejeitado antes do arredondamento, com a mensagem do original', () => {
    const negativo = resultadoCom({ IS: { vIS: d('-0.001') }, IBSCBS: null });
    assert.throws(() => serializarResultado(negativo), (erro) => {
      assert.ok(erro instanceof ErroSerializacao);
      assert.equal(erro.message, 'Números negativos não são permitidos para TDec1302');
      assert.equal(erro.excecao, 'IllegalArgumentException');
      return true;
    });
    const aliquota = resultadoCom({ IS: { pIS: d('-1') }, IBSCBS: null });
    assert.throws(() => serializarResultado(aliquota), { message: 'Números negativos não são permitidos para TDec_0302_04' });
    const quantidade = resultadoCom({ IS: { qTrib: d('-1') }, IBSCBS: null });
    assert.throws(() => serializarResultado(quantidade), { message: 'Números negativos não são permitidos para TDec_1104OpRTC' });
  });

  test('CST, classificação e unidade fora do formato falham na escrita', () => {
    const casos = [
      [{ CSTIS: '12' }, 'TCST deve ser uma string de exatamente 3 dígitos numéricos'],
      [{ CSTIS: '12a' }, 'TCST deve ser uma string de exatamente 3 dígitos numéricos'],
      [{ cClassTribIS: '00001' }, 'TcClassTrib deve ser uma string de exatamente 6 dígitos numéricos'],
      [{ uTrib: '' }, 'uTrib deve ter entre 1 e 6 caracteres'],
      [{ uTrib: 'LITROS1' }, 'uTrib deve ter entre 1 e 6 caracteres'],
    ];
    for (const [campos, mensagem] of casos) {
      assert.throws(
        () => serializarResultado(resultadoCom({ IS: campos, IBSCBS: null })),
        (erro) => erro instanceof ErroSerializacao && erro.message === mensagem && erro.excecao === 'IOException',
      );
    }
    const seisCaracteres = serializarResultado(resultadoCom({ IS: { uTrib: 'LITROS' }, IBSCBS: null }));
    assert.equal(seisCaracteres.objetos[0].tribCalc.IS.uTrib, 'LITROS');
  });

  test('campo fora do esquema ou de tipo errado é falha do motor, não da entrada', () => {
    assert.throws(() => serializarResultado(resultadoCom({ IS: { vXYZ: d('1') }, IBSCBS: null })), TypeError);
    assert.throws(() => serializarResultado(resultadoCom({ IS: { vIS: '1.00' }, IBSCBS: null })), TypeError);
  });

  test('observabilidade: estado do item e erros no formato do original', () => {
    const json = serializarResultadoComObservabilidade({
      oper: null,
      objetos: [
        {
          nObj: 1,
          estadoItem: 'INCONSISTENCIA_ENTRADA',
          tribCalc: null,
          erros: [{ type: '/erros/REG-001', title: 'T', code: 'REG-001', pointer: '/itens/0/cst', detail: 'D' }],
        },
      ],
      total: null,
    });
    assert.equal(
      JSON.stringify(json),
      '{"objetos":[{"nObj":1,"estadoItem":"INCONSISTENCIA_ENTRADA","erros":[{"type":"/erros/REG-001","title":"T","code":"REG-001","pointer":"/itens/0/cst","detail":"D"}]}]}',
    );
  });

  test('o esquema cobre as 94 anotações de serialização do original', () => {
    const contagem = {};
    for (const campos of Object.values(GRUPOS)) {
      for (const [, forma] of campos) if (typeof forma === 'string') contagem[forma] = (contagem[forma] ?? 0) + 1;
    }
    // EstornoCredito é uma classe só, usada no item e no total: seus dois campos contam uma vez.
    assert.deepEqual(
      { moeda: contagem.moeda, aliquota: contagem.aliquota, quantidade: contagem.quantidade },
      { moeda: 57, aliquota: 26, quantidade: 4 },
    );
    assert.deepEqual({ cst: contagem.cst, classificacao: contagem.classificacao, unidade: contagem.unidade }, {
      cst: 3,
      classificacao: 3,
      unidade: 1,
    });
  });
});

describe('texto JSON contra o gabarito oficial de 262 itens', { skip: oficialDisponivel() ? false : 'projeto oficial indisponível' }, () => {
  test('o texto coincide com o gabarito, inclusive a ordem dos campos e a memória de cálculo', async () => {
    const [dados, entrada, gabarito] = await Promise.all([
      carregarRepositorio(),
      lerArquivoOficial('src/test/resources/entradas/calculoscorretos/varios_itens/Teste_Varios_Itens.json'),
      lerArquivoOficial('src/test/resources/saidas/Teste_Varios_Itens.json'),
    ]);
    // O gabarito é anterior ao campo calculoSimulado, que o teste original também desconsidera.
    const obtido = resultadoParaJson(calcularTributos(lerOperacaoJson(entrada), { dados })).replace(
      /,"calculoSimulado":(true|false)/g,
      '',
    );
    assert.equal(obtido, JSON.stringify(JSON.parse(gabarito)));
  });
});
