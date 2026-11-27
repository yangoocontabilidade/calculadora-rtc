import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as principal from 'calculadora-rtc';
import * as navegador from '../src/index.navegador.js';

test('a entrada principal calcula com os dados embutidos e o resultado em JSON', async () => {
  const { carregarDadosEmbutidos, calcularOperacao, lerOperacaoJson, resultadoParaJson } = principal;
  const dados = await carregarDadosEmbutidos();
  const entrada = lerOperacaoJson(
    JSON.stringify({
      id: 'x',
      versao: '1',
      dhFatoGerador: '2027-03-10T10:00:00-03:00',
      municipio: 4314902,
      uf: 'RS',
      itens: [{ numero: 1, ncm: '84713012', cst: '000', cClassTrib: '000001', baseCalculo: 1000 }],
    }),
  );
  assert.match(resultadoParaJson(calcularOperacao(entrada, { dados }).resultado), /"vCBS":"112.00"/);
});

test('sem a opção dados, a entrada principal usa os dados embutidos, carregados uma vez', () => {
  const { calcularOperacao, calcularTributosComObservabilidade, calcularPedagioDaEntrada, dadosEmbutidos, converterOperacao } = principal;
  const operacao = converterOperacao({
    id: 'x',
    versao: '1',
    dhFatoGerador: '2033-03-10T10:00:00-03:00',
    municipio: 4314902,
    uf: 'RS',
    itens: [{ numero: 1, ncm: '84713012', cst: '000', cClassTrib: '000001', baseCalculo: '1000' }],
  });
  const { resultado, aliquotasAplicadas } = calcularOperacao(operacao);
  assert.equal(resultado.objetos[0].tribCalc.IBSCBS.gIBSCBS.gCBS.vCBS.paraTextoPlano(), '113.00000000');
  assert.equal(aliquotasAplicadas[0].cbs.situacao, 'PROJECAO');
  assert.equal(calcularTributosComObservabilidade(operacao).objetos[0].estadoItem, 'CALCULO_SIMULADO');
  const pedagio = calcularPedagioDaEntrada({
    dataHoraEmissao: '2026-06-03T03:00:00-03:00', ufMunicipioOrigem: 'AC', codigoMunicipioOrigem: 1200013,
    cst: '000', cClassTrib: '000002', baseCalculo: '200', trechos: [{ numero: 1, uf: 'AC', municipio: 1200013, extensao: '10' }],
  });
  assert.ok(pedagio.resultado);
  assert.equal(dadosEmbutidos(), dadosEmbutidos());
});

test('a carga síncrona dá o mesmo resultado da carga com conferência do manifesto', async () => {
  const { calcularOperacao, carregarDadosEmbutidos, converterOperacao, resultadoParaJson, dadosEmbutidos } = principal;
  const conferidos = await carregarDadosEmbutidos();
  for (const [cst, cClassTrib, data] of [['000', '000001', '2026'], ['200', '200001', '2029'], ['221', '221002', '2027'], ['550', '550001', '2027']]) {
    const operacao = converterOperacao({
      id: 'x', versao: '1', dhFatoGerador: `${data}-03-10T10:00:00-03:00`, municipio: 4314902, uf: 'RS',
      itens: [{ numero: 1, ncm: '84713012', cst, cClassTrib, baseCalculo: '1000', tributacaoRegular: { cst: '000', cClassTrib: '000001' } }],
    });
    const comoTexto = (dados) => {
      try {
        return resultadoParaJson(calcularOperacao(operacao, { dados }).resultado);
      } catch (erro) {
        return `erro: ${erro.message}`;
      }
    };
    assert.equal(comoTexto(dadosEmbutidos()), comoTexto(conferidos), `${cClassTrib} ${data}`);
  }
});

test('a entrada do navegador não traz o carregamento por disco', () => {
  assert.equal(navegador.carregarDadosEmbutidos, undefined);
  assert.equal(typeof navegador.criarFonteEmMemoria, 'function');
  for (const nome of Object.keys(navegador)) assert.ok(nome in principal, nome);
});
