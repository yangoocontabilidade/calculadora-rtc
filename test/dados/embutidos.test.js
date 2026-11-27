import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PASTA_DOS_DADOS, carregarDadosEmbutidos } from 'calculadora-rtc/dados/embutidos';
import { calcularOperacao, converterOperacao } from 'calculadora-rtc/operacao';

test('os dados do pacote são carregados pelo caminho exportado e permitem calcular', async () => {
  assert.ok(existsSync(join(PASTA_DOS_DADOS, 'MANIFESTO.json')));
  const dados = await carregarDadosEmbutidos();
  const operacao = converterOperacao({
    id: 'x',
    versao: '1',
    dhFatoGerador: '2027-03-10T10:00:00-03:00',
    municipio: 4314902,
    uf: 'RS',
    itens: [{ numero: 1, ncm: '84713012', cst: '000', cClassTrib: '000001', baseCalculo: '1000' }],
  });
  const grupo = calcularOperacao(operacao, { dados }).resultado.objetos[0].tribCalc.IBSCBS.gIBSCBS;
  assert.equal(grupo.gCBS.vCBS.paraTextoPlano(), '112.00000000');
});
