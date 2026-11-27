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

test('a entrada do navegador não traz o carregamento por disco', () => {
  assert.equal(navegador.carregarDadosEmbutidos, undefined);
  assert.equal(typeof navegador.criarFonteEmMemoria, 'function');
  for (const nome of Object.keys(navegador)) assert.ok(nome in principal, nome);
});
