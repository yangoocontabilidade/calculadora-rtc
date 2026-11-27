import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AVISOS_DE_DADOS_SIMULADOS,
  ErroLeituraEntrada,
  ErrosDoCalculo,
  avisoDeDadosSimulados,
  calcularOperacao,
  calcularOperacaoComObservabilidade,
  calcularTributos,
  calcularTributosComObservabilidade,
  dataDoFatoGerador,
  lerOperacaoJson,
  totalizarOperacao,
} from '../../src/operacao/index.js';
import { carregarRepositorio, lerEntradaDoCorpus } from './auxiliares/ambiente.js';
import { ITEM_PADRAO, NOMINAIS_2027, capturarErro, montarOperacao, operacaoComItem } from './auxiliares/cenarios.js';

const dados = await carregarRepositorio();
const BASE_URL = 'http://motor';
const texto = (valor) => valor.paraTexto();

describe('entrada da operação', () => {
  test('números preservam a escala do texto JSON', () => {
    const operacao = lerOperacaoJson('{"municipio":4314902,"itens":[{"numero":1,"baseCalculo":200.50}]}');
    assert.equal(operacao.itens[0].baseCalculo.paraTexto(), '200.50');
    assert.equal(operacao.municipio, 4314902);
  });

  test('tipo de ente ou de operação governamental desconhecido torna a entrada ilegível', () => {
    const ente = capturarErro(() => lerOperacaoJson('{"gCompraGov":{"tpEnteGov":7,"tpOperGov":1},"itens":[]}'));
    assert.ok(ente instanceof ErroLeituraEntrada);
    assert.equal(ente.message, 'Tipo de ente governamental não mapeado');
    const operacaoGov = capturarErro(() => lerOperacaoJson('{"gCompraGov":{"tpEnteGov":1,"tpOperGov":6},"itens":[]}'));
    assert.equal(operacaoGov.message, 'Tipo de operação com ente governamental não mapeado');
  });

  test('a data do fato gerador vem de dhFatoGerador e, na falta dele, de dataHoraEmissao', () => {
    assert.equal(dataDoFatoGerador({ dhFatoGerador: '2027-03-04T23:00:00-03:00', dataHoraEmissao: '2026-01-01T00:00:00Z' }), '2027-03-04');
    assert.equal(dataDoFatoGerador({ dhFatoGerador: null, dataHoraEmissao: '2026-01-02T00:00:00Z' }), '2026-01-02');
    assert.equal(capturarErro(() => dataDoFatoGerador({})).excecao, 'DataFatoGeradorNaoInformadaException');
  });
});

describe('modo normal', () => {
  test('UF derivada do município quando não é informada', () => {
    const resultado = calcularTributos(operacaoComItem({}, { uf: null }), { dados });
    assert.equal(resultado.objetos.length, 1);
  });

  test('município de outra UF interrompe a operação antes dos itens', () => {
    const erro = capturarErro(() => calcularTributos(operacaoComItem({ cst: '999' }, { uf: 'SP' }), { dados }));
    assert.equal(erro.excecao, 'MunicipioNaoPertencenteException');
  });

  test('objetos ordenados por nObj e calculoSimulado pela presença de alíquotas nominais', () => {
    const operacao = montarOperacao([{ ...ITEM_PADRAO, numero: 3 }, { ...ITEM_PADRAO, numero: 1 }, { ...ITEM_PADRAO, numero: 2 }]);
    const { objetos } = calcularTributos(operacao, { dados });
    assert.deepEqual(objetos.map((o) => o.nObj), [1, 2, 3]);
    assert.ok(objetos.every((o) => o.calculoSimulado === false));
  });

  test('com vários itens inválidos vale o erro do primeiro item na ordem de entrada', () => {
    const operacao = montarOperacao([
      { ...ITEM_PADRAO, numero: 9, ncm: '99999999' },
      { ...ITEM_PADRAO, numero: 1, cst: '999' },
    ]);
    assert.equal(capturarErro(() => calcularTributos(operacao, { dados })).excecao, 'NcmNaoEncontradaException');
  });

  test('totais com soma exata e grupos obrigatórios zerados', () => {
    const operacao = montarOperacao([ITEM_PADRAO, { ...ITEM_PADRAO, numero: 2, baseCalculo: '0.01' }]);
    const { total } = calcularTributos(operacao, { dados });
    assert.equal(total.tribCalc.ISTot, null);
    assert.equal(texto(total.tribCalc.IBSCBSTot.vBCIBSCBS), '200.01000000');
    assert.equal(texto(total.tribCalc.IBSCBSTot.gCBS.vCBS), '1.80009000');
    assert.equal(texto(total.tribCalc.IBSCBSTot.gMono.vIBSMono), '0');
    assert.equal(total.tribCalc.IBSCBSTot.gEstornoCred, null);
  });

  test('sem IBS habilitado, sem NBS e sem alíquota nominal, os grupos de IBS não existem', () => {
    const { objetos } = calcularTributos(operacaoComItem(), { dados, ibsHabilitado: false });
    const grupo = objetos[0].tribCalc.IBSCBS.gIBSCBS;
    assert.equal(grupo.gIBSUF, null);
    assert.equal(grupo.gIBSMun, null);
    assert.equal(texto(grupo.vIBS), '0');
    assert.notEqual(grupo.gCBS, null);
  });

  test('com NBS o IBS é calculado mesmo sem habilitação geral', () => {
    const { objetos } = calcularTributos(operacaoComItem({ ncm: null, nbs: '101011100' }), { dados, ibsHabilitado: false });
    assert.notEqual(objetos[0].tribCalc.IBSCBS.gIBSCBS.gIBSUF, null);
  });

  test('a memória injetada recebe cada tributo calculado e preenche o campo', () => {
    const pedidos = [];
    const montarMemoria = (pedido) => {
      pedidos.push(pedido);
      return `memória ${pedido.tributo.sigla}`;
    };
    const { objetos } = calcularTributos(operacaoComItem(), { dados, montarMemoria });
    assert.deepEqual(pedidos.map((p) => p.tributo.sigla), ['CBS', 'IBS_ESTADUAL', 'IBS_MUNICIPAL']);
    assert.equal(objetos[0].tribCalc.IBSCBS.gIBSCBS.gCBS.memoriaCalculo, 'memória CBS');
  });

  test('a memória de cálculo é montada por padrão e pode ser desligada', () => {
    const comMemoria = calcularTributos(operacaoComItem(), { dados });
    const memoria = comMemoria.objetos[0].tribCalc.IBSCBS.gIBSCBS.gCBS.memoriaCalculo;
    assert.equal(typeof memoria, 'string');
    assert.ok(memoria.trim().length > 0);

    const semMemoria = calcularTributos(operacaoComItem(), { dados, montarMemoria: null });
    assert.equal(semMemoria.objetos[0].tribCalc.IBSCBS.gIBSCBS.gCBS.memoriaCalculo, null);
  });

  test('compra governamental: grupo oper com o redutor vigente', () => {
    const { resultado } = calcularOperacao(operacaoComItem({}, { gCompraGov: { tpEnteGov: 2, tpOperGov: 1 } }), { dados });
    assert.equal(resultado.oper.gCompraGov.tpEnteGov, 2);
    assert.equal(resultado.oper.gCompraGov.tpOperGov, 1);
    assert.equal(Number(resultado.oper.gCompraGov.pRedutor.paraTexto()), 0);
  });
});

describe('modo de observabilidade', () => {
  test('um erro por item, estados e totais só dos itens calculados ou simulados', () => {
    const operacao = montarOperacao([
      { ...ITEM_PADRAO, numero: 2, cst: '999' },
      { ...ITEM_PADRAO, numero: 1 },
      { ...ITEM_PADRAO, numero: 3, cClassTrib: '620007', cst: '620', ncm: null },
    ]);
    const { objetos, total } = calcularTributosComObservabilidade(operacao, { dados, baseUrl: BASE_URL });
    assert.deepEqual(objetos.map((o) => [o.nObj, o.estadoItem]), [
      [1, 'CALCULADO'],
      [2, 'INCONSISTENCIA_ENTRADA'],
      [3, 'NAO_IMPLEMENTADO'],
    ]);
    const [erro] = objetos[1].erros;
    assert.equal(erro.code, 'REG-004');
    assert.equal(erro.pointer, '#/itens/0/cst');
    assert.equal(erro.type, `${BASE_URL}/api/calculadora/observabilidade/erros?codigo=REG-004`);
    assert.equal(objetos[2].erros[0].pointer, '#/itens/2/cClassTrib');
    assert.equal(texto(total.tribCalc.IBSCBSTot.vBCIBSCBS), '200.00000000');
  });

  test('o município acima do limite da entrada de erro do corpus é barrado pela validação global', async () => {
    const operacao = await lerEntradaDoCorpus('entradas/observabilidade/entrada_com_erro_422.json');
    const erro = capturarErro(() => calcularOperacaoComObservabilidade(operacao, { dados, baseUrl: BASE_URL }));
    assert.ok(erro instanceof ErrosDoCalculo);
    assert.deepEqual(erro.erros, [
      {
        type: `${BASE_URL}/calculadora/observabilidade/erros?codigo=VAL-006`,
        title: 'Valor acima do máximo permitido',
        code: 'VAL-006',
        pointer: '#/municipio',
        detail: "Campo 'municipio' deve ser menor que ou igual à 9999999, recebido: '12000130'",
      },
    ]);
  });

  test('sem a validação de estrutura, o mesmo município é recusado pela consulta', async () => {
    const operacao = await lerEntradaDoCorpus('entradas/observabilidade/entrada_com_erro_422.json');
    const opcoes = { dados, baseUrl: BASE_URL, validador: null };
    const erro = capturarErro(() => calcularOperacaoComObservabilidade(operacao, opcoes));
    assert.equal(erro.erros[0].code, 'REG-019');
    assert.equal(erro.erros[0].detail, 'Município de código 12000130 não encontrado');
  });

  test('quantidade zero do Imposto Seletivo com alíquota ad rem é erro de regra do item', async () => {
    const operacao = await lerEntradaDoCorpus('entradas/observabilidade/entrada_com_erro_422.json');
    const corrigida = { ...operacao, municipio: 1200013 };
    const { resultado, avisoDadosSimulados } = calcularOperacaoComObservabilidade(corrigida, { dados, baseUrl: BASE_URL });
    const [objeto] = resultado.objetos;
    assert.equal(objeto.estadoItem, 'INCONSISTENCIA_ENTRADA');
    assert.equal(objeto.erros[0].code, 'REG-023');
    assert.equal(objeto.erros[0].detail, 'A quantidade do Imposto Seletivo deve ser maior do que zero para alíquota ad rem');
    assert.equal(resultado.total, null);
    assert.equal(avisoDadosSimulados, AVISOS_DE_DADOS_SIMULADOS.CASO_CALCULOS_SIMULADOS);
  });

  test('item com alíquota projetada fica como cálculo simulado, como no modo normal', () => {
    const operacao = operacaoComItem({ ncm: null }, { dhFatoGerador: '2027-06-01T00:00:00-03:00' });
    assert.equal(calcularTributosComObservabilidade(operacao, { dados }).objetos[0].estadoItem, 'CALCULO_SIMULADO');
    assert.equal(calcularTributos(operacao, { dados }).objetos[0].calculoSimulado, true);
  });

  test('item nulo na lista é recusado na leitura', () => {
    assert.throws(() => lerOperacaoJson(JSON.stringify({ id: 'x', versao: '1', dhFatoGerador: '2026-01-01T00:00:00-03:00', municipio: 4314902, itens: [null] })), (erro) =>
      erro instanceof ErroLeituraEntrada && /item nulo/.test(erro.message));
  });

  test('item com alíquotas nominais fica como cálculo simulado e entra nos totais', () => {
    const operacao = operacaoComItem({ ncm: null, aliquotasNominais: NOMINAIS_2027 }, { dhFatoGerador: '2027-01-01T00:00:00-03:00' });
    const { objetos, total } = calcularTributosComObservabilidade(operacao, { dados });
    assert.equal(objetos[0].estadoItem, 'CALCULO_SIMULADO');
    assert.notEqual(total, null);
  });

  test('erro de operação vira lista de erros com o índice -1', () => {
    const erro = capturarErro(() => calcularTributosComObservabilidade(operacaoComItem({}, { uf: 'ZZ' }), { dados, baseUrl: BASE_URL }));
    assert.ok(erro instanceof ErrosDoCalculo);
    assert.equal(erro.erros[0].code, 'REG-020');
    assert.equal(erro.erros[0].pointer, '#/itens/-1');
  });

  test('violações de estrutura: globais interrompem; as de item impedem só o item', () => {
    const validador = {
      validarOperacao: () => [
        { anotacao: 'NotNull', campo: 'id', mensagem: 'não deve ser nulo' },
        { anotacao: 'NotNull', campo: 'itens[0].cst', mensagem: 'não deve ser nulo' },
      ],
    };
    const globais = capturarErro(() => calcularTributosComObservabilidade(operacaoComItem(), { dados, validador, baseUrl: BASE_URL }));
    assert.equal(globais.erros.length, 1);
    assert.equal(globais.erros[0].pointer, '#/id');
    assert.equal(globais.erros[0].detail, "Campo 'id' não deve ser nulo");

    const doItem = { validarItem: (_item, indice) => (indice === 0 ? [{ anotacao: 'Size', campo: 'cst', mensagem: 'tamanho inválido', valorRejeitado: '1' }] : []) };
    const { objetos } = calcularTributosComObservabilidade(operacaoComItem(), { dados, validador: doItem, baseUrl: BASE_URL });
    assert.equal(objetos[0].estadoItem, 'INCONSISTENCIA_ENTRADA');
    assert.equal(objetos[0].erros[0].detail, "Campo 'cst' tamanho inválido, recebido: '1'");
    assert.equal(objetos[0].erros[0].pointer, '#/itens/0/cst');
  });
});

describe('aviso de dados simulados', () => {
  const operacao = (data, itens) => ({ dhFatoGerador: `${data}T00:00:00-03:00`, itens });
  test('2026: alíquotas fictícias para CST 010, 220 e 221; antes e nos demais, nenhum aviso', () => {
    assert.equal(avisoDeDadosSimulados(operacao('2026-01-01', [{ cst: '010' }])), 5);
    assert.equal(avisoDeDadosSimulados(operacao('2025-12-31', [{ cst: '220' }])), null);
    assert.equal(avisoDeDadosSimulados(operacao('2026-06-01', [{ cst: '000', impostoSeletivo: {} }])), null);
  });

  test('a partir de 2027 o caso depende do conteúdo da operação', () => {
    const compra = { gCompraGov: { tpEnteGov: 1, tpOperGov: 1 } };
    assert.equal(avisoDeDadosSimulados(operacao('2027-01-01', [{ cst: '000' }])), 1);
    assert.equal(avisoDeDadosSimulados({ ...operacao('2027-01-01', [{ cst: '000' }]), ...compra }), 2);
    assert.equal(avisoDeDadosSimulados(operacao('2027-01-01', [{ cst: '000', impostoSeletivo: {} }])), 3);
    assert.equal(avisoDeDadosSimulados({ ...operacao('2027-01-01', [{ cst: '000', impostoSeletivo: {} }]), ...compra }), 4);
    assert.equal(avisoDeDadosSimulados(operacao('2027-01-01', [{ cst: '010' }])), 1);
  });

  test('alíquotas informadas pelo usuário a partir de 2027 são cálculo simulado', () => {
    assert.equal(avisoDeDadosSimulados(operacao('2027-01-01', [{ cst: '000', aliquotasNominais: { cbs: '10' } }])), 6);
    assert.equal(avisoDeDadosSimulados(operacao('2030-01-01', [{ cst: '000', aliquotasNominais: { impostoSeletivo: { adValorem: '5' } } }])), 6);
    assert.equal(avisoDeDadosSimulados(operacao('2027-01-01', [{ cst: '000', aliquotasNominais: {} }])), 1);
  });
});

describe('totais', () => {
  test('lista vazia não tem grupo IBSCBSTot', () => {
    assert.deepEqual(totalizarOperacao([]), { tribCalc: { ISTot: null, IBSCBSTot: null } });
  });
});
