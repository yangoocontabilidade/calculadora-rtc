import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ErroEstruturaEntrada, ErroLeituraEntrada, paraRespostaDeErro } from '../../src/erros/index.js';
import {
  MENSAGENS_EN,
  calcularTributos,
  calcularTributosComObservabilidade,
  criarValidadorDeEstrutura,
  lerOperacaoJson,
  validarEstruturaDaOperacao,
} from '../../src/operacao/index.js';
import { carregarRepositorio, lerArquivoOficial, lerEntradaDoCorpus, oficialDisponivel } from './auxiliares/ambiente.js';
import { ITEM_PADRAO, capturarErro, montarOperacao, operacaoComItem } from './auxiliares/cenarios.js';

const dados = await carregarRepositorio();
const OPCOES_RESPOSTA = { baseUrl: 'http://localhost:8080', instante: '2026-01-01T00:00:00Z' };

const resumo = (violacoes) => violacoes.map(({ anotacao, campo, mensagem }) => `${campo} ${anotacao}: ${mensagem}`);

describe('regras de estrutura da operação', () => {
  test('entrada válida não tem violações', () => {
    assert.deepEqual(validarEstruturaDaOperacao(operacaoComItem()), []);
  });

  test('obrigatórios, limites e tamanho na operação, na ordem de declaração', () => {
    const operacao = { ...operacaoComItem(), id: null, versao: null, municipio: 10000000, uf: 'R', tpDoc: 0 };
    assert.deepEqual(resumo(validarEstruturaDaOperacao(operacao)), [
      'id NotNull: não deve ser nulo',
      'versao NotNull: não deve ser nulo',
      'municipio Max: deve ser menor que ou igual à 9999999',
      'uf Size: tamanho deve ser entre 2 e 2',
      'tpDoc Min: deve ser maior que ou igual à 1',
    ]);
  });

  test('lista de itens ausente ou vazia', () => {
    const semItens = { ...operacaoComItem(), itens: null };
    assert.deepEqual(resumo(validarEstruturaDaOperacao(semItens)), ['itens NotEmpty: não deve estar vazio']);
    const vazia = { ...operacaoComItem(), itens: [] };
    assert.deepEqual(resumo(validarEstruturaDaOperacao(vazia)), ['itens NotEmpty: não deve estar vazio']);
  });

  test('CST e classificação: mensagem própria para dígitos e tamanho exato', () => {
    const operacao = operacaoComItem({ cst: '0a', cClassTrib: '1234567' });
    assert.deepEqual(resumo(validarEstruturaDaOperacao(operacao)), [
      'itens[0].cst Pattern: Informar somente dígitos',
      'itens[0].cst Size: tamanho deve ser entre 3 e 3',
      'itens[0].cClassTrib Size: tamanho deve ser entre 6 e 6',
    ]);
  });

  test('dígitos: zeros à direita não contam, e o limite inteiro vale para a base', () => {
    const aceitas = ['9999999999999.99', '0.10000', '1E+12', '0'];
    for (const baseCalculo of aceitas) {
      assert.deepEqual(validarEstruturaDaOperacao(operacaoComItem({ baseCalculo })), [], baseCalculo);
    }
    const recusadas = ['10000000000000', '0.001', '1E+13'];
    for (const baseCalculo of recusadas) {
      assert.deepEqual(
        resumo(validarEstruturaDaOperacao(operacaoComItem({ baseCalculo }))),
        ['itens[0].baseCalculo Digits: valor numérico fora do limite (<13 dígitos>.<2 dígitos> esperado)'],
        baseCalculo,
      );
    }
  });

  test('base negativa viola não negatividade; quantidade do item aceita negativo', () => {
    const operacao = operacaoComItem({ baseCalculo: '-1', quantidade: '-1' });
    assert.deepEqual(resumo(validarEstruturaDaOperacao(operacao)), [
      'itens[0].baseCalculo PositiveOrZero: deve ser maior que ou igual à 0',
    ]);
  });

  test('grupos em cascata: Imposto Seletivo, componentes e alíquotas nominais', () => {
    const operacao = operacaoComItem({
      impostoSeletivo: { cst: '000', cClassTrib: '000001', quantidade: '-2' },
      gComponentesBC: { vProd: '-1' },
      aliquotasNominais: { cbs: '100.00001', impostoSeletivo: { adValorem: '1', adRem: '-0.01' } },
    });
    assert.deepEqual(resumo(validarEstruturaDaOperacao(operacao)), [
      'itens[0].impostoSeletivo.baseCalculo NotNull: não deve ser nulo',
      'itens[0].impostoSeletivo.quantidade PositiveOrZero: deve ser maior que ou igual à 0',
      'itens[0].gComponentesBC.vProd PositiveOrZero: deve ser maior que ou igual à 0',
      'itens[0].aliquotasNominais.cbs Digits: valor numérico fora do limite (<3 dígitos>.<4 dígitos> esperado)',
      'itens[0].aliquotasNominais.cbs DecimalMax: deve ser menor que ou igual a 100.00',
      'itens[0].aliquotasNominais.impostoSeletivo.adRem DecimalMin: deve ser maior que ou igual a 0.00',
    ]);
  });

  test('compra governamental exige o ente, mas não o tipo de operação', () => {
    const operacao = operacaoComItem({}, { gCompraGov: { tpEnteGov: null, tpOperGov: null } });
    assert.deepEqual(resumo(validarEstruturaDaOperacao(operacao)), ['gCompraGov.tpEnteGov NotNull: não deve ser nulo']);
  });

  test('a tabela de mensagens pode ser trocada', () => {
    const validador = criarValidadorDeEstrutura({ mensagens: MENSAGENS_EN });
    const violacoes = validador.validarOperacao({ ...operacaoComItem({ cst: null }), uf: 'RSX' });
    assert.deepEqual(resumo(violacoes), ['uf Size: size must be between 2 and 2', 'itens[0].cst NotNull: must not be null']);
  });
});

describe('modo normal: violações de estrutura antes do cálculo', () => {
  test('a resposta é a de campos inválidos do original', () => {
    const operacao = montarOperacao([{ ...ITEM_PADRAO, cst: null }, { ...ITEM_PADRAO, numero: 0 }]);
    const erro = capturarErro(() => calcularTributos(operacao, { dados }));
    assert.ok(erro instanceof ErroEstruturaEntrada);
    assert.deepEqual(paraRespostaDeErro(erro, OPCOES_RESPOSTA), {
      type: 'http://localhost:8080/errors/erro-de-sistema-nao-previsto',
      title: 'Campos inválidos.',
      status: 400,
      detail:
        'Um ou mais campos são inválidos - [itens[0].cst: não deve ser nulo] [itens[1].numero: deve ser maior que ou igual à 1] ',
      timestamp: '2026-01-01T00:00:00Z',
    });
  });

  test('a validação pode ser desligada, e o núcleo ainda recusa a base negativa', () => {
    const operacao = operacaoComItem({ baseCalculo: '-1' });
    assert.throws(() => calcularTributos(operacao, { dados }), ErroEstruturaEntrada);
    assert.throws(() => calcularTributos(operacao, { dados, validador: null }), { excecao: 'ErroGenericoValidacaoException' });
  });
});

describe('observabilidade: violações por item', () => {
  test('o item inválido relata todas as violações e não é calculado; os demais seguem', () => {
    const operacao = montarOperacao([{ ...ITEM_PADRAO, numero: 1, cst: '0a', baseCalculo: '-5' }, { ...ITEM_PADRAO, numero: 2 }]);
    const { objetos } = calcularTributosComObservabilidade(operacao, { dados, baseUrl: 'http://x' });
    assert.equal(objetos[0].estadoItem, 'INCONSISTENCIA_ENTRADA');
    assert.deepEqual(
      objetos[0].erros.map(({ code, pointer, detail }) => [code, pointer, detail]),
      [
        ['VAL-009', '#/itens/0/cst', "Campo 'cst' Informar somente dígitos, recebido: '0a'"],
        ['VAL-004', '#/itens/0/cst', "Campo 'cst' tamanho deve ser entre 3 e 3, recebido: '0a'"],
        ['VAL-013', '#/itens/0/baseCalculo', "Campo 'baseCalculo' deve ser maior que ou igual à 0, recebido: '-5'"],
      ],
    );
    assert.equal(objetos[1].estadoItem, 'CALCULADO');
  });
});

describe('leitura: data e hora', () => {
  const comData = (valor) => JSON.stringify({ id: 'x', versao: '1', municipio: 4314902, dhFatoGerador: valor, itens: [] });
  const mensagem = (valor) =>
    `Campo 'dhFatoGerador' [${valor}] inválido. Formato esperado: 'yyyy-MM-dd'T'HH:mm:ss[.SSS]XXX'. ` +
    "Exemplo de valor: '2026-01-05T13:45:00-03:00 ou 2026-05-22T10:57:23Z'";

  test('formatos aceitos', () => {
    const aceitos = [
      '2026-01-05T13:45:00-03:00', '2026-05-22T10:57:23Z', '2028-02-29T00:00:00+18:00', '2026-01-01T23:59:59-00:00',
      '2026-01-05T13:45:00.000Z', '2026-01-05T13:45:00.123456-03:00',
    ];
    for (const valor of aceitos) {
      assert.equal(lerOperacaoJson(comData(valor)).dhFatoGerador, valor);
    }
  });

  test('formato ou data inexistente são corpo ilegível, com a mensagem do leitor', () => {
    const recusados = [
      '2026-01-05', '2026-01-05T13:45:00', '2026-01-05T13:45:00,000Z', '2026-01-05T13:45:00.Z', '2026-01-05 13:45:00Z',
      '2026-13-01T00:00:00Z', '2026-02-29T00:00:00Z', '2026-04-31T00:00:00Z', '2026-01-01T24:00:00Z',
      '2026-01-01T00:60:00Z', '2026-01-01T00:00:00+18:01', '2026-01-01T00:00:00+05:60',
    ];
    for (const valor of recusados) {
      const erro = capturarErro(() => lerOperacaoJson(comData(valor)));
      assert.ok(erro instanceof ErroLeituraEntrada, valor);
      assert.equal(erro.message, mensagem(valor));
      assert.equal(paraRespostaDeErro(erro, OPCOES_RESPOSTA).status, 400);
    }
  });
});

describe('casos do teste oficial de base de cálculo não informada', { skip: oficialDisponivel() ? false : 'projeto oficial indisponível' }, () => {
  test('sem base geral, a estrutura passa e o erro é de domínio', async () => {
    const texto = await lerArquivoOficial('src/test/resources/entradas/validacoes/Teste_validacao_23_BaseCalculoNaoInformadaException.json');
    const operacao = lerOperacaoJson(texto);
    assert.deepEqual(validarEstruturaDaOperacao(operacao), []);
    const resposta = paraRespostaDeErro(capturarErro(() => calcularTributos(operacao, { dados })), OPCOES_RESPOSTA);
    assert.equal(resposta.title, 'Base de cálculo não informada');
  });

  test('Imposto Seletivo sem base é campo inválido', async () => {
    const operacao = await lerEntradaDoCorpus('entradas/Teste_000001_2.json');
    operacao.itens[0].impostoSeletivo.baseCalculo = null;
    const resposta = paraRespostaDeErro(capturarErro(() => calcularTributos(operacao, { dados })), OPCOES_RESPOSTA);
    assert.equal(resposta.title, 'Campos inválidos.');
    assert.equal(resposta.status, 400);
  });
});
