import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { ErroCarregamentoDeDados, carregarDados } from '../../src/dados/index.js';
import { criarFonteArquivos } from '../../src/dados/fonte-arquivos.js';

const base = criarFonteArquivos(fileURLToPath(new URL('../../dados', import.meta.url)));

/** Fonte com os dados do projeto, exceto os arquivos substituídos. */
const fonteCom = (substitutos) => ({
  async ler(nome) {
    if (!Object.hasOwn(substitutos, nome)) return base.ler(nome);
    const conteudo = substitutos[nome];
    if (conteudo === undefined) throw new Error(`Arquivo ausente: ${nome}`);
    return typeof conteudo === 'string' ? JSON.parse(conteudo) : conteudo;
  },
});

describe('arquivos de alíquotas opcionais', () => {
  test('arquivo ausente desliga o recurso', async () => {
    const dados = await carregarDados(fonteCom({ 'monofasia-combustiveis.json': undefined }));
    assert.equal(dados.monofasia, null);
  });

  test('JSON malformado interrompe a carga com o nome do arquivo', async () => {
    await assert.rejects(carregarDados(fonteCom({ 'aliquotas-gerais.json': '{ "anos": [ ,' })), (erro) =>
      erro instanceof ErroCarregamentoDeDados && /aliquotas-gerais.json: JSON inválido/.test(erro.message));
  });

  test('estrutura inválida interrompe a carga com o nome do arquivo', async () => {
    await assert.rejects(carregarDados(fonteCom({ 'regimes-aliquota-fixa.json': { classificacoes: { 221002: {} } } })), (erro) =>
      erro instanceof ErroCarregamentoDeDados && erro.message.startsWith('regimes-aliquota-fixa.json: '));
    await assert.rejects(carregarDados(fonteCom({ 'aliquotas-proprias.json': {} })), (erro) =>
      erro instanceof ErroCarregamentoDeDados && /aliquotas-proprias.json: o conteúdo deve ser uma lista/.test(erro.message));
  });
});
