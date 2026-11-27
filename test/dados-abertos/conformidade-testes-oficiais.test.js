import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { lerJsonDecimal } from '../../src/numerico/index.js';
import { paraRespostaDeErro } from '../../src/erros/index.js';
import { paraJsonComDecimais } from '../../src/contrato/index.js';
import { consultarDadosAbertos, criarServicoDeDadosAbertos } from '../../src/dados-abertos/index.js';
import { RAIZ_OFICIAL, carregarRepositorio, lerArquivoOficial, lerLiterais, oficialDisponivel } from '../operacao/auxiliares/ambiente.js';
import { extrairCasosGet, lerJsonPath } from './auxiliares/testes-get-java.js';

/*
 * Os testes de controlador de dados abertos do projeto oficial são lidos do repositório e
 * executados no motor. Cada método vira um ou mais casos (um por linha de parâmetros). Os
 * métodos que o extrator não lê estão transcritos ou excluídos abaixo, com o motivo.
 */

const PASTA = 'src/test/java/br/gov/serpro/rtc/testesintegracao/dadosabertos/';
const CONTROLADORES = ['controller/DadosAbertosControllerTest.java', 'controller/DadosAbertosNcmVigentesControllerIT.java'];

/** Métodos não executados, com o motivo. */
const EXCLUIDOS = new Map([
  ['teste_controller_consultarNcmsVigentesDeveRetornarCachePublicoUmaHora', 'verifica o cabeçalho HTTP de cache, que não faz parte da biblioteca'],
]);

/** Métodos com asserções fora da cadeia de expectativas, conferidos no teste transcrito ao final. */
const TRANSCRITOS = new Set([
  'teste_semFiltros_mesmaQuantidadeDoEndpointCbsIbs',
  'teste_siglaDfe_reduzOuMantemLista',
  'teste_siglaDfeCombinadaComAtores_aplicaELogico',
]);

const STATUS = {
  isOk: (s) => s === 200,
  is2xxSuccessful: (s) => s >= 200 && s < 300,
  isBadRequest: (s) => s === 400,
  isNotFound: (s) => s === 404,
  is4xxClientError: (s) => s >= 400 && s < 500,
  isUnprocessableEntity: (s) => s === 422,
  isInternalServerError: (s) => s === 500,
};

/** Versão da aplicação que o teste oficial de controlador injeta por propriedade, com o perfil de teste. */
const APLICACAO_DO_TESTE = { versaoAplicacao: 'feature-calculo-SNAPSHOT-b7bb06d6', perfis: ['testes'] };

const disponivel = oficialDisponivel();
const servico = disponivel ? criarServicoDeDadosAbertos(await carregarRepositorio()) : null;

/** Executa como o controlador: corpo JSON da resposta ou corpo de erro, lido de volta como JSON. */
function executar({ caminho, parametros }) {
  const [semConsulta, consulta] = caminho.split('?');
  const todos = { ...Object.fromEntries(new URLSearchParams(consulta ?? '')), ...parametros };
  try {
    const { corpo } = consultarDadosAbertos(servico, semConsulta, todos, { aplicacao: APLICACAO_DO_TESTE });
    return { status: 200, corpo: lerJsonDecimal(paraJsonComDecimais(corpo)) };
  } catch (erro) {
    if (erro instanceof RangeError && /Rota/.test(erro.message)) throw erro;
    const resposta = paraRespostaDeErro(erro, { baseUrl: '', instante: '2026-01-01T00:00:00Z' });
    return { status: resposta.status, corpo: resposta, erro };
  }
}

/** Valores lidos do JSON: decimais viram número, como o JsonPath os entrega ao comparador. */
const comoJson = (valor) => (valor && typeof valor === 'object' && 'paraTexto' in valor ? Number(valor.paraTexto()) : Array.isArray(valor) ? valor.map(comoJson) : valor);

function conferir(expectativa, resposta) {
  if (expectativa.tipo === 'status') return STATUS[expectativa.verificacao](resposta.status);
  const valor = comoJson(lerJsonPath(resposta.corpo, expectativa.caminho));
  switch (expectativa.verificacao) {
    case 'matcher':
      return expectativa.comparador.testar(valor);
    case 'value':
      return expectativa.comparador ? expectativa.comparador.testar(valor) : typeof expectativa.valor === 'number' ? Number(valor) === expectativa.valor : valor === expectativa.valor;
    case 'isArray':
      return Array.isArray(valor);
    case 'doesNotExist':
      return valor === undefined || valor === null;
    case 'exists':
      return valor !== undefined;
    case 'isEmpty':
      return Array.isArray(valor) ? valor.length === 0 : valor === undefined || valor === null || valor === '';
    case 'isNotEmpty':
      return valor !== undefined && valor !== null && !(Array.isArray(valor) && valor.length === 0);
    default:
      throw new Error(`verificação sem tradução: ${expectativa.verificacao}`);
  }
}

const descrever = (e) => (e.tipo === 'status' ? `status ${e.verificacao}` : `${e.caminho} ${e.verificacao} ${e.comparador?.descricao ?? JSON.stringify(e.valor ?? '')}`);

const arquivos = disponivel
  ? [...(await readdir(join(RAIZ_OFICIAL, PASTA))).filter((nome) => nome.endsWith('.java')), ...CONTROLADORES]
  : [];
const extraidos = await Promise.all(arquivos.map(async (arquivo) => ({ arquivo, ...extrairCasosGet(await lerArquivoOficial(PASTA + arquivo)) })));
const executados = new Map();

describe('testes oficiais de dados abertos executados no motor', { skip: disponivel ? false : 'projeto oficial indisponível' }, () => {
  for (const { arquivo, casos, naoExtraidos } of extraidos) {
    describe(arquivo, () => {
      for (const caso of casos) {
        const metodo = caso.metodo.replace(/\[\d+]$/, '');
        const motivo = EXCLUIDOS.get(metodo);
        test(caso.metodo, { skip: motivo ?? false }, () => {
          const resposta = executar(caso);
          const falhas = caso.expectativas.filter((e) => !conferir(e, resposta)).map(descrever);
          assert.deepEqual(falhas, [], resposta.erro?.message ?? paraJsonComDecimais(resposta.corpo).slice(0, 300));
          executados.set(caso.metodo, caso);
        });
      }
      test('métodos não extraídos estão transcritos ou excluídos', () => {
        const pendentes = naoExtraidos.filter(({ metodo }) => !TRANSCRITOS.has(metodo) && !EXCLUIDOS.has(metodo));
        assert.deepEqual(pendentes, []);
      });
    });
  }

  describe('métodos transcritos de Teste_dadosabertos_16_classificacoesPorAtores', () => {
    const quantidade = (caminho, parametros = {}) =>
      consultarDadosAbertos(servico, caminho, { data: '2027-01-01', ...parametros }).corpo.length;
    const codigos = (parametros) =>
      consultarDadosAbertos(servico, '/classificacoes-tributarias/cbs-ibs/por-atores', { data: '2027-01-01', ...parametros }).corpo.map((c) => c.codigo);

    test('teste_semFiltros_mesmaQuantidadeDoEndpointCbsIbs', () => {
      const semFiltro = quantidade('/classificacoes-tributarias/cbs-ibs');
      assert.ok(semFiltro > 0);
      assert.equal(quantidade('/classificacoes-tributarias/cbs-ibs/por-atores'), semFiltro);
    });

    test('teste_siglaDfe_reduzOuMantemLista', () => {
      const semFiltro = quantidade('/classificacoes-tributarias/cbs-ibs/por-atores');
      const comSigla = quantidade('/classificacoes-tributarias/cbs-ibs/por-atores', { siglaDfe: 'NFe' });
      assert.ok(comSigla > 0);
      assert.ok(comSigla <= semFiltro);
    });

    test('teste_siglaDfeCombinadaComAtores_aplicaELogico', () => {
      const soAtores = new Set(codigos({ fornecedor: '27', adquirente: '28' }));
      const combinados = codigos({ fornecedor: '27', adquirente: '28', siglaDfe: 'NFe' });
      assert.ok(combinados.every((codigo) => soAtores.has(codigo)));
    });
  });

  test('cada literal aplicável da tabela F corresponde a uma expectativa conferida', async () => {
    const literais = (await lerLiterais()).filter((literal) => literal.tabela === 'F');
    assert.equal(literais.length, 80);
    const naoCobertos = literais.filter((literal) => {
      if (EXCLUIDOS.has(literal.origem.metodo)) return false;
      const casos = [...executados.entries()].filter(([nome]) => nome.replace(/\[\d+]$/, '') === literal.origem.metodo).map(([, caso]) => caso);
      return casos.length === 0;
    });
    assert.deepEqual(naoCobertos.map((literal) => `${literal.id} ${literal.origem.metodo}`), []);
  });
});
