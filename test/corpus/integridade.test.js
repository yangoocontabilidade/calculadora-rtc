import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { conferirCaso, exigeArquivosOficiais } from './conferencia-deducoes.js';

const PASTA_CORPUS = import.meta.dirname;
const RAIZ_OFICIAL = process.env.CALCULADORA_OFICIAL ? resolve(process.env.CALCULADORA_OFICIAL) : null;
const OFICIAL_DISPONIVEL = RAIZ_OFICIAL !== null && existsSync(RAIZ_OFICIAL);
const SEM_OFICIAL = OFICIAL_DISPONIVEL ? false : 'defina CALCULADORA_OFICIAL com o caminho de um clone da calculadora oficial';

const TIPOS_DE_COMPARACAO = new Set([
  'numerica_arredondada', 'numerica_exata', 'numerica_double', 'texto_exato',
  'nulo', 'booleano', 'inteiro', 'status_http', 'contagem',
]);
const TABELAS = new Set(['A', 'B', 'C', 'D', 'E', 'F']);
const SITUACOES_DE_CONFERENCIA = new Set(['CONFERE', 'DIVERGE', 'NAO_APLICAVEL']);
const IDS_DE_DEDUCAO = Array.from({ length: 14 }, (_, i) => `DM-${String(i + 1).padStart(2, '0')}`);

const lerJson = (nome) => JSON.parse(readFileSync(join(PASTA_CORPUS, nome), 'utf8'));
const sha256 = (caminho) => createHash('sha256').update(readFileSync(caminho)).digest('hex');
const ehTexto = (valor) => typeof valor === 'string' && valor.length > 0;

const { literais } = lerJson('literais.json');
const { recursos } = lerJson('recursos.json');
const { deducoes } = lerJson('deducoes.json');

function idsSequenciais(registros, prefixo) {
  return registros.every((registro, indice) => registro.id === `${prefixo}-${String(indice + 1).padStart(4, '0')}`);
}

describe('literais (classe L)', () => {
  test('ids são únicos e sequenciais', () => {
    assert.equal(new Set(literais.map((l) => l.id)).size, literais.length);
    assert.ok(idsSequenciais(literais, 'LIT'));
  });

  test('todos têm classe L, tabela conhecida e campos obrigatórios', () => {
    for (const literal of literais) {
      assert.equal(literal.classe, 'L', literal.id);
      assert.ok(TABELAS.has(literal.tabela), literal.id);
      for (const campo of ['tst', 'cenario', 'campo', 'tolerancia']) {
        assert.ok(ehTexto(literal[campo]), `${literal.id}: ${campo}`);
      }
      assert.ok(TIPOS_DE_COMPARACAO.has(literal.tipo_comparacao), literal.id);
      assert.equal(typeof literal.oraculo_fraco, 'boolean', literal.id);
      assert.equal(typeof literal.desativado, 'boolean', literal.id);
      assert.ok(literal.escala === null || Number.isInteger(literal.escala), literal.id);
    }
  });

  test('o valor esperado é sempre texto', () => {
    for (const literal of literais) {
      assert.equal(typeof literal.valor_esperado, 'string', literal.id);
      assert.ok(literal.valor_esperado.length > 0, literal.id);
    }
  });

  test('todo registro tem origem', () => {
    for (const { id, origem } of literais) {
      assert.ok(ehTexto(origem.arquivo), id);
      assert.ok(['teste_java', 'recurso_json'].includes(origem.tipo), id);
      assert.ok(ehTexto(origem.metodo) || ehTexto(origem.recurso), id);
      assert.ok(Number.isInteger(origem.linha) || ehTexto(origem.linhas) || ehTexto(origem.recurso), `${id}: sem linha`);
    }
  });

  test('só a comparação com arredondamento pode ser oráculo fraco, e só com escala menor que 2', () => {
    for (const literal of literais.filter((l) => l.oraculo_fraco)) {
      assert.equal(literal.tipo_comparacao, 'numerica_arredondada', literal.id);
      assert.ok(literal.escala < 2, literal.id);
    }
  });

  test('comparação de texto, nulo e status não carrega escala numérica fraca', () => {
    for (const literal of literais.filter((l) => l.tipo_comparacao !== 'numerica_arredondada')) {
      assert.equal(literal.oraculo_fraco, false, literal.id);
    }
  });

  test('toda entrada copiada citada por um literal existe entre os recursos copiados', () => {
    const copias = new Set(recursos.filter((r) => r.copiado).map((r) => r.copia.caminho));
    for (const literal of literais.filter((l) => l.entrada_copia)) {
      assert.ok(copias.has(literal.entrada_copia), `${literal.id}: ${literal.entrada_copia}`);
    }
  });

  test('os arquivos de origem existem no repositório oficial', { skip: SEM_OFICIAL }, () => {
    const arquivos = new Set(literais.flatMap((l) => [l.origem.arquivo, l.origem.recurso].filter(Boolean)));
    for (const arquivo of arquivos) {
      assert.ok(existsSync(join(RAIZ_OFICIAL, arquivo)), arquivo);
    }
  });
});

describe('recursos (classe R)', () => {
  test('ids são únicos e sequenciais, com os campos obrigatórios', () => {
    assert.equal(new Set(recursos.map((r) => r.id)).size, recursos.length);
    assert.ok(idsSequenciais(recursos, 'REC'));
    for (const recurso of recursos) {
      assert.equal(recurso.classe, 'R', recurso.id);
      assert.ok(ehTexto(recurso.caminho_oficial), recurso.id);
      assert.ok(ehTexto(recurso.finalidade), recurso.id);
      assert.ok(ehTexto(recurso.tst), recurso.id);
      assert.match(recurso.sha256, /^[0-9a-f]{64}$/, recurso.id);
      assert.ok(Array.isArray(recurso.consumidores), recurso.id);
    }
  });

  test('caminhos oficiais são únicos', () => {
    assert.equal(new Set(recursos.map((r) => r.caminho_oficial)).size, recursos.length);
  });

  test('os hashes dos recursos coincidem com os arquivos do repositório oficial', { skip: SEM_OFICIAL }, () => {
    for (const recurso of recursos) {
      const caminho = join(RAIZ_OFICIAL, recurso.caminho_oficial);
      assert.ok(existsSync(caminho), recurso.caminho_oficial);
      assert.equal(sha256(caminho), recurso.sha256, recurso.caminho_oficial);
    }
  });

  test('cada cópia tem o mesmo hash do original e do registro', { skip: SEM_OFICIAL }, () => {
    for (const recurso of recursos.filter((r) => r.copiado)) {
      const copia = join(PASTA_CORPUS, recurso.copia.caminho);
      assert.ok(existsSync(copia), recurso.copia.caminho);
      assert.equal(recurso.copia.sha256, recurso.sha256, recurso.id);
      assert.equal(sha256(copia), sha256(join(RAIZ_OFICIAL, recurso.caminho_oficial)), recurso.id);
    }
  });

  test('as cópias registradas conferem com o disco mesmo sem o repositório oficial', () => {
    for (const recurso of recursos.filter((r) => r.copiado)) {
      assert.equal(sha256(join(PASTA_CORPUS, recurso.copia.caminho)), recurso.copia.sha256, recurso.id);
    }
  });

  test('arquivos grandes não são copiados', () => {
    for (const recurso of recursos.filter((r) => r.bytes > 200 * 1024)) {
      assert.equal(recurso.copiado, false, recurso.id);
      assert.ok(ehTexto(recurso.motivo_sem_copia), recurso.id);
    }
  });

  test('o gabarito de 262 itens declara os totais', () => {
    const gabarito = recursos.find((r) => r.caminho_oficial.endsWith('saidas/Teste_Varios_Itens.json'));
    assert.equal(gabarito.totais_declarados['IBSCBSTot.gCBS.vCBS'], '779.17');
    assert.equal(gabarito.totais_declarados['ISTot.vIS'], '4257.00');
    assert.equal(gabarito.resumo.itens_na_entrada, 262);
  });
});

describe('deduções (classe D)', () => {
  test('cobrem DM-01 a DM-14 sem repetição', () => {
    assert.deepEqual(deducoes.map((d) => d.id), IDS_DE_DEDUCAO);
  });

  test('têm classe D, origem, resultado em texto e ainda não revisadas por segunda pessoa', () => {
    for (const deducao of deducoes) {
      assert.equal(deducao.classe, 'D', deducao.id);
      assert.equal(deducao.revisao_segunda_pessoa, false, deducao.id);
      assert.ok(ehTexto(deducao.origem.documento), deducao.id);
      assert.ok(ehTexto(deducao.resultado_esperado), deducao.id);
      assert.ok(SITUACOES_DE_CONFERENCIA.has(deducao.conferencia.situacao), deducao.id);
      assert.ok(deducao.casos.length > 0, deducao.id);
    }
  });

  test('os ids dos casos são únicos e cada resultado aponta para um passo', () => {
    const ids = deducoes.flatMap((d) => d.casos.map((c) => c.id));
    assert.equal(new Set(ids).size, ids.length);
    for (const caso of deducoes.flatMap((d) => d.casos)) {
      assert.ok(ehTexto(caso.resultado_esperado), caso.id);
      const passos = new Set(caso.passos.map((p) => p.id));
      for (const resultado of caso.resultados) {
        assert.ok(passos.has(resultado.passo), `${caso.id}: ${resultado.passo}`);
        assert.equal(typeof resultado.valor, 'string', caso.id);
      }
      for (const passo of caso.passos.filter((p) => p.op)) {
        assert.equal(typeof passo.esperado, 'string', `${caso.id}/${passo.id}`);
      }
    }
  });

  test('o recálculo com o módulo numérico confirma a situação registrada', () => {
    for (const deducao of deducoes.filter((d) => d.conferencia.situacao !== 'NAO_APLICAVEL')) {
      for (const caso of deducao.casos) {
        if (exigeArquivosOficiais(caso) && !OFICIAL_DISPONIVEL) {
          continue;
        }
        const { divergencias } = conferirCaso(caso, { raizOficial: RAIZ_OFICIAL });
        assert.deepEqual(divergencias, [], caso.id);
      }
      assert.equal(deducao.conferencia.situacao, 'CONFERE', deducao.id);
    }
  });
});
