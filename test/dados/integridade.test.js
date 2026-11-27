import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Decimal } from '../../src/numerico/index.js';

const PASTA = fileURLToPath(new URL('../../dados/', import.meta.url));
const COMMIT = '150cccbe414d4a5edea703e4f7a424af5aa222c7';

const lerBytes = (arquivo) => readFileSync(PASTA + arquivo);
const lerJson = (arquivo) => JSON.parse(lerBytes(arquivo).toString('utf8'));

const manifesto = lerJson('MANIFESTO.json');
const arquivosDeTabela = manifesto.arquivos.filter((a) => a.linhas !== null);
const tabelas = Object.fromEntries(
  arquivosDeTabela.map((a) => {
    const conteudo = lerJson(a.arquivo);
    return [conteudo.procedencia.tabelaOrigem, conteudo];
  }),
);

const posicao = (tabela, nome) => tabela.colunas.findIndex((c) => c.nome === nome);
const coluna = (tabela, nome) => tabela.linhas.map((l) => l[posicao(tabela, nome)]);
const registros = (tabela) => tabela.linhas.map((l) => Object.fromEntries(tabela.colunas.map((c, i) => [c.nome, l[i]])));

describe('manifesto', () => {
  test('identifica a versão do conjunto e a origem', () => {
    assert.match(manifesto.versaoConjuntoDados, /^1\.6\.1-\d+$/);
    assert.ok(!Number.isNaN(Date.parse(manifesto.geradoEm)));
    assert.equal(manifesto.origem.versao, '1.6.1');
    assert.equal(manifesto.origem.commit, COMMIT);
    assert.equal(manifesto.origem.licenca, 'MIT');
  });

  test('lista exatamente as tabelas oficiais da pasta', () => {
    // As alíquotas gerais e próprias são dados da calculadora, fora do conjunto gerado dos scripts oficiais.
    const foraDoManifesto = new Set(['MANIFESTO.json', 'aliquotas-gerais.json', 'aliquotas-proprias.json', 'imposto-seletivo-automatico.json', 'regimes-aliquota-fixa.json', 'monofasia-combustiveis.json']);
    const naPasta = readdirSync(PASTA).filter((n) => n.endsWith('.json') && !foraDoManifesto.has(n)).sort();
    assert.deepEqual(manifesto.arquivos.map((a) => a.arquivo).sort(), naPasta);
  });

  test('o hash SHA-256 de cada arquivo confere', () => {
    for (const { arquivo, sha256 } of manifesto.arquivos) {
      assert.equal(createHash('sha256').update(lerBytes(arquivo)).digest('hex'), sha256, arquivo);
    }
  });

  test('a contagem de linhas de cada tabela confere', () => {
    for (const { arquivo, linhas } of arquivosDeTabela) {
      assert.equal(lerJson(arquivo).linhas.length, linhas, arquivo);
    }
  });

  test('o aviso de procedência traz o commit e a licença MIT', () => {
    const aviso = readFileSync(PASTA + 'NOTICE.md', 'utf8');
    assert.ok(aviso.includes(COMMIT));
    assert.ok(aviso.includes('MIT License'));
  });
});

describe('estrutura das tabelas', () => {
  test('toda tabela traz procedência completa', () => {
    for (const [nome, tabela] of Object.entries(tabelas)) {
      const p = tabela.procedencia;
      assert.equal(p.repositorioOficial, 'https://github.com/ReceitaFederal/calculadora-rtc-regime-regular', nome);
      assert.equal(p.versao, '1.6.1', nome);
      assert.equal(p.commit, COMMIT, nome);
      assert.equal(p.licenca, 'MIT', nome);
      assert.ok(Array.isArray(p.migracoesQueAlteram), nome);
      assert.ok(p.migracoesQueAlteram.length > 0, nome);
    }
  });

  test('cada linha tem uma célula por coluna', () => {
    for (const [nome, tabela] of Object.entries(tabelas)) {
      for (const linha of tabela.linhas) assert.equal(linha.length, tabela.colunas.length, nome);
    }
  });

  test('datas de vigência são texto ISO ou nulas', () => {
    for (const [nome, tabela] of Object.entries(tabelas)) {
      tabela.colunas.forEach((c, i) => {
        if (!c.nome.endsWith('_VIGENCIA')) return;
        for (const linha of tabela.linhas) {
          assert.ok(linha[i] === null || /^\d{4}-\d{2}-\d{2}$/.test(linha[i]), `${nome}.${c.nome}: ${linha[i]}`);
        }
      });
    }
  });

  test('colunas decimais só contêm texto decimal', () => {
    for (const [nome, tabela] of Object.entries(tabelas)) {
      tabela.colunas.forEach((c, i) => {
        if (!c.decimal) return;
        for (const linha of tabela.linhas) {
          const valor = linha[i];
          assert.ok(valor === null || (typeof valor === 'string' && /^-?\d+(\.\d+)?$/.test(valor)), `${nome}.${c.nome}: ${valor}`);
        }
      });
    }
  });

  test('nenhum número JSON tem parte fracionária', () => {
    for (const [nome, tabela] of Object.entries(tabelas)) {
      for (const linha of tabela.linhas) {
        for (const valor of linha) {
          if (typeof valor === 'number') assert.ok(Number.isInteger(valor), `${nome}: ${valor}`);
        }
      }
    }
  });

  test('todas as colunas declaradas REAL estão marcadas como decimais', () => {
    for (const [nome, tabela] of Object.entries(tabelas)) {
      for (const c of tabela.colunas.filter((x) => /^REAL/i.test(x.tipoDeclarado))) {
        assert.equal(c.decimal, true, `${nome}.${c.nome}`);
      }
    }
  });
});

describe('estado final documentado pela análise', () => {
  const igualDecimal = (texto, esperado) => texto !== null && Decimal.de(texto).igual(Decimal.de(esperado));

  test('43 tratamentos tributários', () => {
    assert.equal(tabelas.TRATAMENTO_TRIBUTARIO.linhas.length, 43);
  });

  test('16 tratamentos com inPossuiAjuste igual a 1', () => {
    const ajustes = coluna(tabelas.TRATAMENTO_TRIBUTARIO, 'TRTR_IN_POSSUI_AJUSTE');
    assert.equal(ajustes.filter((v) => v === 1).length, 16);
    assert.ok(ajustes.every((v) => v === 0 || v === 1));
  });

  test('21 expressões distintas nas sete colunas de expressão', () => {
    const tabela = tabelas.TRATAMENTO_TRIBUTARIO;
    const colunasDeExpressao = tabela.colunas.map((c) => c.nome).filter((n) => n.startsWith('TRTR_EXPRESSAO_'));
    assert.equal(colunasDeExpressao.length, 7);
    const distintas = new Set(colunasDeExpressao.flatMap((n) => coluna(tabela, n)).filter((v) => v !== null && v !== ''));
    assert.equal(distintas.size, 21);
  });

  test('redutor de compra governamental: 0.0 sem fim de vigência', () => {
    const [redutor, ...resto] = registros(tabelas.REDUTOR_COMPRA_GOVERNAMENTAL);
    assert.equal(resto.length, 0);
    assert.ok(igualDecimal(redutor.RCGO_VALOR, '0.0'));
    assert.equal(redutor.RCGO_INICIO_VIGENCIA, '2026-01-01');
    assert.equal(redutor.RCGO_FIM_VIGENCIA, null);
  });

  test('alíquota padrão vazia', () => {
    assert.equal(tabelas.ALIQUOTA_PADRAO.linhas.length, 0);
  });

  test('alíquotas de referência só de 2026: CBS 0.90, IBS UF 0.10, IBS município 0.00', () => {
    const porTributo = Object.fromEntries(registros(tabelas.ALIQUOTA_REFERENCIA).map((r) => [r.ALRE_TBTO_ID, r]));
    assert.deepEqual(Object.keys(porTributo).sort(), ['2', '3', '4']);
    assert.ok(igualDecimal(porTributo[2].ALRE_VALOR, '0.90'));
    assert.ok(igualDecimal(porTributo[3].ALRE_VALOR, '0.10'));
    assert.ok(igualDecimal(porTributo[4].ALRE_VALOR, '0.00'));
    for (const r of Object.values(porTributo)) {
      assert.equal(r.ALRE_INICIO_VIGENCIA, '2026-01-01');
      assert.equal(r.ALRE_FIM_VIGENCIA, '2026-12-31');
    }
  });

  test('alíquotas do Imposto Seletivo anuladas', () => {
    const adValorem = registros(tabelas.ALIQUOTA_AD_VALOREM).filter((r) => r.AADV_TBTO_ID === 1);
    const adRem = registros(tabelas.ALIQUOTA_AD_REM).filter((r) => r.AARE_TBTO_ID === 1);
    assert.equal(adValorem.length, 37);
    assert.equal(adRem.length, 2);
    assert.ok(adValorem.every((r) => r.AADV_VALOR === null));
    assert.ok(adRem.every((r) => r.AARE_VALOR === null));
  });

  test('seis textos de tipo de alíquota e contagens 62/82/29/8/7/5 somando 193', () => {
    const classificacoes = tabelas.CLASSIFICACAO_TRIBUTARIA;
    const contagem = {};
    for (const tipo of coluna(classificacoes, 'CLTR_TIPO_ALIQUOTA')) contagem[tipo] = (contagem[tipo] ?? 0) + 1;
    assert.deepEqual(contagem, {
      'Padrão': 62,
      'Sem alíquota': 82,
      'Alíquotas Combinadas (Ad Valorem e Ad Rem)': 29,
      'Uniforme setorial': 8,
      'Fixa': 7,
      'Uniforme nacional (referência)': 5,
    });
    assert.equal(classificacoes.linhas.length, 193);
  });

  test('uma ligação tratamento-classificação por classificação', () => {
    const ligacoes = tabelas.TRATAMENTO_CLASSIFICACAO;
    assert.equal(ligacoes.linhas.length, 193);
    assert.equal(new Set(coluna(ligacoes, 'TRCL_CLTR_ID')).size, 193);
  });
});
