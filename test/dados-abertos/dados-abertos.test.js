import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { carregarDados, criarFonteEmMemoria, criarRepositorio } from '../../src/dados/index.js';
import { paraRespostaDeErro } from '../../src/erros/index.js';
import { paraJsonComDecimais } from '../../src/contrato/index.js';
import { consultarDadosAbertos, criarServicoDeDadosAbertos } from '../../src/dados-abertos/index.js';
import { carregarRepositorio } from '../operacao/auxiliares/ambiente.js';
import { capturarErro } from '../operacao/auxiliares/cenarios.js';

const servico = criarServicoDeDadosAbertos(await carregarRepositorio());
const consultar = (caminho, parametros, opcoes) => consultarDadosAbertos(servico, caminho, parametros, opcoes);
const json = (caminho, parametros) => paraJsonComDecimais(consultar(caminho, parametros).corpo);
const resposta = (caminho, parametros) => paraRespostaDeErro(capturarErro(() => consultar(caminho, parametros)), { baseUrl: '', instante: 'x' });

describe('formato das respostas de dados abertos', () => {
  test('percentual de redução sai com a forma do Double do original', () => {
    const classificacao = JSON.parse(json('/classificacoes-tributarias/cbs-ibs/class-trib/000001', { data: '2027-01-01' }));
    assert.equal(json('/classificacoes-tributarias/cbs-ibs/class-trib/000001', { data: '2027-01-01' }).includes('"percentualReducaoCbs":0.0'), true);
    assert.equal(classificacao.dataAtualizacao, '2025-12-15');
    assert.equal(classificacao.tipoReceitaBrutaSimplesNacional, 1);
  });

  test('nas consultas de Imposto Seletivo sai a data de atualização da classificação', async () => {
    // Nos dados 1.6.1 as classificações do Imposto Seletivo não têm data; uma data fictícia mostra a leitura.
    const pasta = new URL('../../dados/', import.meta.url);
    const arquivos = Object.fromEntries(
      readdirSync(pasta).filter((nome) => nome.endsWith('.json')).map((nome) => [nome, JSON.parse(readFileSync(new URL(nome, pasta), 'utf8'))]),
    );
    const tabela = arquivos['classificacao_tributaria.json'];
    const coluna = tabela.colunas.findIndex((c) => c.nome === 'CLTR_DATA_ATUALIZACAO');
    tabela.linhas = tabela.linhas.map((linha) => (linha[coluna] === null ? linha.with(coluna, '2026-03-10') : linha));
    const dados = criarRepositorio(await carregarDados(criarFonteEmMemoria(arquivos), { verificarManifesto: false }));
    const lista = consultarDadosAbertos(criarServicoDeDadosAbertos(dados), '/classificacoes-tributarias/imposto-seletivo', { data: '2027-01-01' }).corpo;
    assert.ok(lista.length > 0);
    assert.ok(lista.every((classificacao) => classificacao.dataAtualizacao === '2026-03-10'));
  });

  test('transferências de IBS fixas e redutores com fim de vigência omitido quando aberto', () => {
    assert.equal(
      json('/transferencias-ibs'),
      '[{"valor":0,"inicioVigencia":"2026-01-01","fimVigencia":"2026-12-31"},{"valor":100,"inicioVigencia":"2027-01-01"}]',
    );
    assert.equal(json('/redutores-compra-governamental'), '[{"valor":0.0,"inicioVigencia":"2026-01-01"}]');
  });

  test('aviso de dados simulados só nas consultas que o enviam e a partir de 2027', () => {
    assert.equal(consultar('/aliquota-uniao', { data: '2026-01-01' }).avisoDadosSimulados, null);
    assert.equal(consultar('/classificacoes-tributarias/imposto-seletivo', { data: '2027-01-01' }).avisoDadosSimulados, 1);
    assert.equal(consultar('/ncm', { ncm: '24021000', data: '2027-01-01' }).avisoDadosSimulados, 1);
    assert.equal(consultar('/nbs', { nbs: '114052200', data: '2027-01-01' }).avisoDadosSimulados, null);
    assert.equal(consultar('/classificacoes-tributarias/cbs-ibs', { data: '2027-01-01' }).avisoDadosSimulados, null);
  });

  test('grupos de DF-e: código normalizado, modelo como texto e ordem pela posição', () => {
    const [mercadorias] = consultar('/dfe/grupos', { data: '2027-01-01' }).corpo;
    assert.deepEqual(mercadorias.tipos[0], { codigo: 'NFE', titulo: 'Nota Fiscal Eletrônica', modelo: '55', ordem: 1 });
    assert.equal(mercadorias.ordem, 1);
    const semData = consultar('/dfe/grupos', {}, { hoje: () => '2027-01-01' }).corpo;
    assert.deepEqual(semData, consultar('/dfe/grupos', { data: '2027-01-01' }).corpo);
  });
});

describe('parâmetros e erros como no controlador do original', () => {
  test('parâmetro obrigatório ausente ou vazio', () => {
    for (const parametros of [{}, { data: '' }]) {
      assert.deepEqual(resposta('/nbs/lista', parametros), {
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
        detail: "Required parameter 'data' is not present.",
      });
    }
  });

  test('data, número e papel inválidos são tipo de argumento inválido', () => {
    assert.equal(resposta('/nbs/lista', { data: '2026-02-30' }).detail, 'Parâmetro inválido [data: 2026-02-30] ');
    assert.equal(resposta('/aliquota-uf', { codigoUf: 'AC', data: '2026-01-01' }).detail, 'Parâmetro inválido [codigoUf: AC] ');
    assert.equal(resposta('/classificacoes-tributarias/abc', { data: '2026-01-01' }).detail, 'Parâmetro inválido [idSituacaoTributaria: abc] ');
    assert.equal(resposta('/ator/grupos', { data: '2027-01-01', papel: 'fornecedor' }).status, 400);
    assert.equal(consultar('/aliquota-uf', { codigoUf: '0xC', data: '2026-01-01' }).corpo.aliquotaReferencia.paraTexto(), '0.1');
  });

  test('NCM e NBS fora do formato são campo inválido (400), com a mensagem da validação', () => {
    const r = resposta('/ncm', { ncm: '2402a', data: '2027-01-01' });
    assert.equal(r.status, 400);
    assert.equal(r.title, 'Campo inválido');
    assert.equal(r.detail, 'O campo NCM deve conter somente dígitos.');
    assert.equal(resposta('/classificacoes-tributarias/ncm-aplicavel', { cClassTrib: '000001', ncm: '1234', dataOcorrenciaFatoGerador: '2027-01-01' }).detail, 'O campo NCM deve ter exatamente 8 dígitos.');
  });

  test('sigla de DF-e desconhecida é verificada depois da classificação', () => {
    assert.equal(resposta('/nomenclatura/XYZ/999999', { data: '2027-01-01' }).title, 'Classificação tributária não encontrada');
    assert.equal(resposta('/nomenclatura/XYZ/000001', { data: '2027-01-01' }).title, 'Sigla DFe não reconhecida');
  });

  test('situações do Imposto Seletivo só para documentos com o tributo', () => {
    assert.deepEqual(consultar('/situacoes-tributarias/is', { siglaDfe: 'NFSe', data: '2027-01-01' }).corpo, []);
    assert.ok(consultar('/situacoes-tributarias/is', { siglaDfe: 'nf-e', data: '2027-01-01' }).corpo.length > 0);
  });

  test('versão: prefixo até -SNAPSHOT- retirado e perfil local exibido como online', () => {
    const { corpo } = consultar('/versao', {}, { aplicacao: { versaoAplicacao: '1.6.1', perfis: ['local'] } });
    assert.equal(corpo.versaoApp, '1.6.1');
    assert.equal(corpo.ambiente, 'online');
    assert.equal(consultar('/versao').corpo.ambiente, 'default');
  });

  test('rota inexistente', () => {
    assert.throws(() => consultar('/nao-existe'), RangeError);
  });
});
