#!/usr/bin/env node
// Gera os dados da calculadora a partir da calculadora oficial. Não é usado pelo cálculo.
//
// Aplica os scripts SQL do repositório oficial, na ordem do Flyway, em um
// SQLite temporário e grava o estado final de cada tabela em dados/*.json.
//
// Uso: node ferramentas/gerar-dados.js --oficial=<clone da calculadora oficial> [--saida=<pasta>]
//        [--modo=hibrido|transacional|automatico] [--banco=<arquivo.db>]
//
// Sem --oficial, o clone é lido da variável CALCULADORA_OFICIAL.
//
// Modos de transação (o Flyway não é usado; o modo define o efeito dos PRAGMA):
//   hibrido       cada migração numa transação, com PRAGMA foreign_keys efetivo
//                 (a transação é confirmada e reaberta em torno dele). Padrão.
//   transacional  cada migração numa transação; PRAGMA foreign_keys é ignorado pelo SQLite.
//   automatico    sem transação explícita; cada instrução confirma sozinha.

import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Decimal } from '../src/numerico/index.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const ORIGEM = Object.freeze({
  repositorioOficial: 'https://github.com/ReceitaFederal/calculadora-rtc-regime-regular',
  versao: '1.6.1',
  commit: '150cccbe414d4a5edea703e4f7a424af5aa222c7',
  licenca: 'MIT',
});

const VERSAO_CONJUNTO_DADOS = '1.6.1-1';

const TIPOS_DECLARADOS_DECIMAIS = /^(REAL|FLOAT|DOUBLE|NUMERIC|DECIMAL)/i;

const COLUNAS_DE_EXPRESSAO = [
  'TRTR_EXPRESSAO_ALIQUOTA',
  'TRTR_EXPRESSAO_ALIQUOTA_EFETIVA',
  'TRTR_EXPRESSAO_BASE_CALCULO',
  'TRTR_EXPRESSAO_TRIBUTO_CALCULADO',
  'TRTR_EXPRESSAO_TRIBUTO_DEVIDO',
  'TRTR_EXPRESSAO_PERCENTUAL_DIFERIMENTO',
  'TRTR_EXPRESSAO_VALOR_DIFERIMENTO',
];

// ---------------------------------------------------------------- argumentos

function lerArgumentos(argv) {
  const opcoes = {
    oficial: process.env.CALCULADORA_OFICIAL ? resolve(process.env.CALCULADORA_OFICIAL) : null,
    saida: join(RAIZ, 'dados'),
    modo: 'hibrido',
    banco: null,
  };
  for (const argumento of argv) {
    const [, chave, valor] = /^--([a-z]+)=(.*)$/.exec(argumento) ?? [];
    if (!(chave in opcoes)) throw new Error(`Argumento desconhecido: ${argumento}`);
    opcoes[chave] = chave === 'modo' ? valor : resolve(valor);
  }
  if (opcoes.oficial === null) {
    throw new Error('Informe o clone da calculadora oficial com --oficial=<pasta> ou CALCULADORA_OFICIAL');
  }
  if (!['hibrido', 'transacional', 'automatico'].includes(opcoes.modo)) {
    throw new Error(`Modo inválido: ${opcoes.modo}`);
  }
  return opcoes;
}

// ------------------------------------------------- ordem das migrações

function numeroDaVersao(nome) {
  return Number(/^V(\d+)__/.exec(nome)?.[1] ?? NaN);
}

function listarScripts(pastaSql) {
  const criacao = join(pastaSql, 'criacao');
  const manutencao = join(pastaSql, 'manutencao');
  const baseline = readdirSync(criacao).filter((n) => /^B\d+__.*\.sql$/.test(n));
  const versionadas = readdirSync(manutencao)
    .filter((n) => numeroDaVersao(n) >= 0)
    .sort((a, b) => numeroDaVersao(a) - numeroDaVersao(b));
  if (baseline.length !== 1) throw new Error('Esperado exatamente um baseline B*');

  const script = (pasta, arquivo, tipo, transacional) => ({
    id: arquivo.split('__')[0].replace(/\.sql$/, ''),
    caminho: join(pasta, arquivo),
    arquivo,
    tipo,
    transacional,
  });
  return [
    script(criacao, 'beforeMigrate.sql', 'callback', false),
    script(criacao, baseline[0], 'baseline', true),
    ...versionadas.map((n) => script(manutencao, n, 'versionada', true)),
    script(criacao, 'afterMigrate.sql', 'callback', false),
  ];
}

// ------------------------------------------------- separação de instruções

/**
 * Divide o texto SQL em instruções, descartando comentários. Respeita
 * literais, identificadores entre aspas e o corpo de CREATE TRIGGER.
 * @param {string} texto
 * @returns {{ numero: number, linha: number, sql: string }[]}
 */
export function dividirInstrucoes(texto) {
  const instrucoes = [];
  let corpo = '';
  let linhaInicio = null;
  let linha = 1;
  let i = 0;

  const fechar = () => {
    if (corpo.trim() !== '') {
      instrucoes.push({ numero: instrucoes.length + 1, linha: linhaInicio, sql: corpo.trim() });
    }
    corpo = '';
    linhaInicio = null;
  };
  const acrescentar = (trecho) => {
    if (linhaInicio === null && trecho.trim() !== '') linhaInicio = linha;
    corpo += trecho;
  };

  while (i < texto.length) {
    const c = texto[i];
    const par = texto.slice(i, i + 2);
    if (par === '--') {
      const fim = texto.indexOf('\n', i);
      i = fim === -1 ? texto.length : fim;
    } else if (par === '/*') {
      const fim = texto.indexOf('*/', i + 2);
      const bloco = texto.slice(i, fim === -1 ? texto.length : fim + 2);
      linha += bloco.split('\n').length - 1;
      i += bloco.length;
      corpo += ' ';
    } else if (c === "'" || c === '"' || c === '`' || c === '[') {
      const literal = lerEntreAspas(texto, i);
      acrescentar(literal);
      linha += literal.split('\n').length - 1;
      i += literal.length;
    } else if (c === ';' && !dentroDeTrigger(corpo)) {
      fechar();
      i += 1;
    } else {
      if (c === '\n') linha += 1;
      acrescentar(c);
      i += 1;
    }
  }
  fechar();
  return instrucoes;
}

function lerEntreAspas(texto, inicio) {
  const abre = texto[inicio];
  const fecha = abre === '[' ? ']' : abre;
  let i = inicio + 1;
  while (i < texto.length) {
    if (texto[i] === fecha) {
      if (texto[i + 1] === fecha && abre !== '[') i += 2;
      else return texto.slice(inicio, i + 1);
    } else {
      i += 1;
    }
  }
  return texto.slice(inicio);
}

function dentroDeTrigger(corpo) {
  return /^\s*CREATE\s+(TEMP(ORARY)?\s+)?TRIGGER\b/i.test(corpo) && !/\bEND\s*$/i.test(corpo);
}

// --------------------------------------------- tabelas afetadas por instrução

const PADRAO_NOME = '[`"\\[]?([A-Za-z_][A-Za-z0-9_]*)[`"\\]]?';
const PADROES_ALTERACAO = [
  new RegExp(`^(?:INSERT(?:\\s+OR\\s+\\w+)?|REPLACE)\\s+INTO\\s+${PADRAO_NOME}`, 'i'),
  new RegExp(`^UPDATE(?:\\s+OR\\s+\\w+)?\\s+${PADRAO_NOME}`, 'i'),
  new RegExp(`^DELETE\\s+FROM\\s+${PADRAO_NOME}`, 'i'),
  new RegExp(`^CREATE\\s+(?:TEMP(?:ORARY)?\\s+)?TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?${PADRAO_NOME}`, 'i'),
  new RegExp(`^DROP\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?${PADRAO_NOME}`, 'i'),
  new RegExp(`^ALTER\\s+TABLE\\s+${PADRAO_NOME}`, 'i'),
];
const PADRAO_RENOMEACAO = new RegExp(`^ALTER\\s+TABLE\\s+${PADRAO_NOME}\\s+RENAME\\s+TO\\s+${PADRAO_NOME}`, 'i');

/**
 * Registra, para cada tabela, os scripts com instruções que a alteram.
 * Tabelas renomeadas herdam o histórico da tabela de origem.
 */
class HistoricoDeAlteracoes {
  #porTabela = new Map();

  registrar(idScript, sql) {
    const renomeacao = PADRAO_RENOMEACAO.exec(sql);
    if (renomeacao) return this.#renomear(idScript, renomeacao[1], renomeacao[2]);
    for (const padrao of PADROES_ALTERACAO) {
      const achado = padrao.exec(sql);
      if (achado) return this.#marcar(achado[1], idScript);
    }
  }

  #marcar(tabela, idScript) {
    const chave = tabela.toUpperCase();
    if (!this.#porTabela.has(chave)) this.#porTabela.set(chave, new Set());
    this.#porTabela.get(chave).add(idScript);
  }

  #renomear(idScript, origem, destino) {
    const anteriores = this.#porTabela.get(origem.toUpperCase()) ?? new Set();
    this.#marcar(destino, idScript);
    for (const id of anteriores) this.#marcar(destino, id);
    this.#porTabela.delete(origem.toUpperCase());
  }

  de(tabela) {
    return [...(this.#porTabela.get(tabela.toUpperCase()) ?? [])].sort();
  }
}

// ---------------------------------------------------------- aplicação dos SQL

/**
 * @typedef {{ script: string, instrucao: number, linha: number, sql: string, erro: string }} Falha
 */

function resumir(sql) {
  const linha = sql.replace(/\s+/g, ' ');
  return linha.length > 160 ? `${linha.slice(0, 157)}...` : linha;
}

function executarInstrucao(db, instrucao, script, relatorio) {
  try {
    const linhas = db.prepare(instrucao.sql).all();
    if (/^PRAGMA\s+(integrity_check|foreign_key_check)/i.test(instrucao.sql)) {
      relatorio.verificacoes.push({ script: script.id, comando: resumir(instrucao.sql), linhas: linhas.map((l) => ({ ...l })) });
    }
  } catch (erro) {
    relatorio.falhas.push({
      script: script.arquivo,
      instrucao: instrucao.numero,
      linha: instrucao.linha,
      sql: resumir(instrucao.sql),
      erro: erro.message,
    });
  }
}

function tentar(db, comando, script, relatorio) {
  try {
    db.exec(comando);
  } catch (erro) {
    relatorio.falhas.push({ script: script.arquivo, instrucao: 0, linha: 0, sql: comando, erro: erro.message });
  }
}

const ALTERA_CHAVES_ESTRANGEIRAS = /^PRAGMA\s+foreign_keys\b/i;

// O SQLite ignora PRAGMA foreign_keys dentro de transação; o modo híbrido
// fecha a transação para que o comando tenha efeito e a reabre em seguida.
function executarNoModoHibrido(db, instrucao, script, relatorio) {
  tentar(db, 'COMMIT', script, relatorio);
  executarInstrucao(db, instrucao, script, relatorio);
  tentar(db, 'BEGIN', script, relatorio);
}

function aplicarScript(db, script, modo, historico, relatorio) {
  const instrucoes = dividirInstrucoes(readFileSync(script.caminho, 'utf8'));
  const emTransacao = modo !== 'automatico' && script.transacional;
  if (emTransacao) tentar(db, 'BEGIN', script, relatorio);
  for (const instrucao of instrucoes) {
    historico.registrar(script.id, instrucao.sql);
    if (emTransacao && modo === 'hibrido' && ALTERA_CHAVES_ESTRANGEIRAS.test(instrucao.sql)) {
      executarNoModoHibrido(db, instrucao, script, relatorio);
    } else {
      executarInstrucao(db, instrucao, script, relatorio);
    }
  }
  if (emTransacao) tentar(db, 'COMMIT', script, relatorio);
  relatorio.scripts.push({ id: script.id, arquivo: script.arquivo, tipo: script.tipo, instrucoes: instrucoes.length });
}

function aplicarTodos(db, scripts, modo, historico) {
  const relatorio = { scripts: [], falhas: [], verificacoes: [] };
  for (const script of scripts) aplicarScript(db, script, modo, historico, relatorio);
  return relatorio;
}

// ------------------------------------------------------------ extração

function listarTabelas(db) {
  return db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name")
    .all()
    .map((l) => l.name);
}

const aspas = (nome) => `"${nome.replaceAll('"', '""')}"`;

function colunasDaTabela(db, tabela) {
  return db.prepare(`PRAGMA table_info(${aspas(tabela)})`).all()
    .map((c) => ({ nome: c.name, tipoDeclarado: c.type }));
}

function temValorReal(db, tabela, coluna) {
  const sql = `SELECT 1 FROM ${aspas(tabela)} WHERE typeof(${aspas(coluna)}) = 'real' LIMIT 1`;
  return db.prepare(sql).all().length > 0;
}

function ehColunaDecimal(db, tabela, coluna) {
  return TIPOS_DECLARADOS_DECIMAIS.test(coluna.tipoDeclarado) || temValorReal(db, tabela, coluna.nome);
}

/**
 * Valores reais em que o texto de 15 dígitos significativos não reproduz o
 * mesmo número binário: carregam resíduo da conversão decimal para binário.
 */
function acharResiduosBinarios(db, tabela, coluna) {
  const c = aspas(coluna);
  const sql = `SELECT rowid AS linha, CAST(${c} AS TEXT) AS texto, printf('%!.20g', ${c}) AS expansao
    FROM ${aspas(tabela)}
    WHERE typeof(${c}) = 'real' AND CAST(CAST(${c} AS TEXT) AS REAL) <> ${c}`;
  return db.prepare(sql).all().map((l) => ({ tabela, coluna, rowid: l.linha, texto: l.texto, expansaoBinaria: l.expansao }));
}

function contarTiposDecimais(db, tabela, coluna) {
  const c = aspas(coluna);
  const sql = `SELECT typeof(${c}) AS tipo, COUNT(*) AS n FROM ${aspas(tabela)} GROUP BY 1`;
  return Object.fromEntries(db.prepare(sql).all().map((l) => [l.tipo, l.n]));
}

function textosComExpoente(db, tabela, coluna) {
  const c = aspas(coluna);
  const sql = `SELECT DISTINCT CAST(${c} AS TEXT) AS texto FROM ${aspas(tabela)} WHERE CAST(${c} AS TEXT) LIKE '%e%'`;
  return db.prepare(sql).all().map((l) => l.texto);
}

function extrairTabela(db, tabela, diagnostico) {
  const colunas = colunasDaTabela(db, tabela).map((c) => ({
    ...c,
    decimal: ehColunaDecimal(db, tabela, c),
  }));
  for (const coluna of colunas.filter((c) => c.decimal)) {
    diagnostico.residuos.push(...acharResiduosBinarios(db, tabela, coluna.nome));
    diagnostico.tiposDecimais.push({ tabela, coluna: coluna.nome, tipos: contarTiposDecimais(db, tabela, coluna.nome) });
    for (const texto of textosComExpoente(db, tabela, coluna.nome)) {
      diagnostico.comExpoente.push({ tabela, coluna: coluna.nome, texto });
    }
  }
  const selecao = colunas
    .map((c) => (c.decimal ? `CAST(${aspas(c.nome)} AS TEXT)` : aspas(c.nome)))
    .join(', ');
  const consulta = db.prepare(`SELECT ${selecao} FROM ${aspas(tabela)} ORDER BY rowid`);
  consulta.setReturnArrays(true);
  const linhas = consulta.all();
  verificarInteirosSeguros(tabela, linhas);
  return { colunas, linhas: linhas.map((l) => [...l]) };
}

function verificarInteirosSeguros(tabela, linhas) {
  for (const linha of linhas) {
    for (const valor of linha) {
      if (typeof valor === 'number' && !Number.isSafeInteger(valor)) {
        throw new Error(`Valor numérico fora do intervalo inteiro seguro em ${tabela}: ${valor}`);
      }
      if (typeof valor === 'bigint' || valor instanceof Uint8Array) {
        throw new Error(`Valor inesperado em ${tabela}`);
      }
    }
  }
}

const paraCarimboSqlite = (data) => data.toISOString().slice(0, 19).replace('T', ' ');

/**
 * Algumas migrações gravam datetime('now') em VERSAO_BASE_DADO: o valor é a
 * hora em que o banco foi gerado, não um dado da base. Esses carimbos são
 * trocados por NULL para que a geração seja reprodutível.
 */
function neutralizarCarimbosDeAplicacao(tabelas, janela, diagnostico) {
  const tabela = tabelas.VERSAO_BASE_DADO;
  const posData = indiceDe(tabela, 'VRBD_DATA');
  const posId = indiceDe(tabela, 'VRBD_ID');
  const [de, ate] = [paraCarimboSqlite(new Date(janela.inicio - 2000)), paraCarimboSqlite(new Date(janela.fim + 2000))];
  for (const linha of tabela.linhas) {
    if (typeof linha[posData] === 'string' && linha[posData] >= de && linha[posData] <= ate) {
      diagnostico.carimbosNeutralizados.push(linha[posId]);
      linha[posData] = null;
    }
  }
  tabela.observacao = "VRBD_DATA recebe datetime('now') em algumas migrações; esses carimbos de aplicação foram gravados como null.";
}

function extrairTudo(db, janela) {
  const diagnostico = { residuos: [], tiposDecimais: [], comExpoente: [], carimbosNeutralizados: [] };
  const tabelas = {};
  for (const tabela of listarTabelas(db)) tabelas[tabela] = extrairTabela(db, tabela, diagnostico);
  neutralizarCarimbosDeAplicacao(tabelas, janela, diagnostico);
  return { tabelas, diagnostico };
}

// ------------------------------------------------------------ conferências

const indiceDe = (tabela, coluna) => tabela.colunas.findIndex((c) => c.nome === coluna);
const coluna = (tabela, nome) => tabela.linhas.map((l) => l[indiceDe(tabela, nome)]);

const iguaisDecimais = (texto, esperado) => texto !== null && Decimal.de(texto).igual(Decimal.de(esperado));

function contagemPor(valores) {
  const mapa = {};
  for (const v of valores) mapa[v] = (mapa[v] ?? 0) + 1;
  return mapa;
}

const mesmoConjunto = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

/** Cada item: descrição, valor esperado, valor obtido e veredito. */
export function conferirEstadoFinal(tabelas) {
  const conferencias = [];
  const registrar = (id, descricao, esperado, obtido, confere) => {
    conferencias.push({ id, descricao, esperado, obtido, resultado: confere ? 'CONFERE' : 'DIVERGE' });
  };
  const igual = (id, descricao, esperado, obtido) => registrar(id, descricao, esperado, obtido, esperado === obtido);

  const tratamentos = tabelas.TRATAMENTO_TRIBUTARIO;
  igual('C01', 'Tratamentos tributários', 43, tratamentos.linhas.length);
  igual('C02', 'Tratamentos com TRTR_IN_POSSUI_AJUSTE = 1', 16,
    coluna(tratamentos, 'TRTR_IN_POSSUI_AJUSTE').filter((v) => v === 1).length);
  const expressoes = new Set(COLUNAS_DE_EXPRESSAO.flatMap((n) => coluna(tratamentos, n)).filter((v) => v !== null && v !== ''));
  igual('C03', 'Expressões distintas (sete colunas, sem NULL nem vazio)', 21, expressoes.size);

  const redutor = tabelas.REDUTOR_COMPRA_GOVERNAMENTAL;
  const [valorRedutor, fimRedutor] = [coluna(redutor, 'RCGO_VALOR')[0], coluna(redutor, 'RCGO_FIM_VIGENCIA')[0]];
  registrar('C04', 'Redutor de compra governamental: uma linha, valor 0.0, sem fim de vigência',
    '1 linha; 0.0; fim nulo', `${redutor.linhas.length} linha(s); ${valorRedutor}; fim ${fimRedutor}`,
    redutor.linhas.length === 1 && iguaisDecimais(valorRedutor, '0.0') && fimRedutor === null);

  igual('C05', 'Linhas de ALIQUOTA_PADRAO', 0, tabelas.ALIQUOTA_PADRAO.linhas.length);
  conferirReferencia(tabelas.ALIQUOTA_REFERENCIA, registrar);
  conferirImpostoSeletivo(tabelas, registrar);
  conferirTiposDeAliquota(tabelas.CLASSIFICACAO_TRIBUTARIA, igual, registrar);
  return conferencias;
}

function conferirReferencia(tabela, registrar) {
  const esperado = { 2: '0.90', 3: '0.10', 4: '0.00' };
  const obtido = Object.fromEntries(tabela.linhas.map((l) => [l[indiceDe(tabela, 'ALRE_TBTO_ID')], l]));
  const confere = tabela.linhas.length === 3 && Object.entries(esperado).every(([tributo, valor]) => {
    const linha = obtido[tributo];
    return linha
      && iguaisDecimais(linha[indiceDe(tabela, 'ALRE_VALOR')], valor)
      && linha[indiceDe(tabela, 'ALRE_INICIO_VIGENCIA')] === '2026-01-01'
      && linha[indiceDe(tabela, 'ALRE_FIM_VIGENCIA')] === '2026-12-31';
  });
  const resumo = tabela.linhas.map((l) => `tributo ${l[indiceDe(tabela, 'ALRE_TBTO_ID')]}: ${l[indiceDe(tabela, 'ALRE_VALOR')]} (${l[indiceDe(tabela, 'ALRE_INICIO_VIGENCIA')]} a ${l[indiceDe(tabela, 'ALRE_FIM_VIGENCIA')]})`);
  registrar('C06', 'Alíquotas de referência: só 2026, CBS 0.90, IBS UF 0.10, IBS município 0.00',
    '3 linhas de 2026', resumo.join('; '), confere);
}

function conferirImpostoSeletivo(tabelas, registrar) {
  const nulosDoSeletivo = (nomeTabela, prefixo) => {
    const t = tabelas[nomeTabela];
    const linhas = t.linhas.filter((l) => l[indiceDe(t, `${prefixo}_TBTO_ID`)] === 1);
    return { total: linhas.length, nulos: linhas.filter((l) => l[indiceDe(t, `${prefixo}_VALOR`)] === null).length };
  };
  const adValorem = nulosDoSeletivo('ALIQUOTA_AD_VALOREM', 'AADV');
  const adRem = nulosDoSeletivo('ALIQUOTA_AD_REM', 'AARE');
  registrar('C07', 'Alíquotas do Imposto Seletivo anuladas pelo afterMigrate (ad valorem e ad rem)',
    'todas nulas (37 e 2)',
    `ad valorem ${adValorem.nulos} de ${adValorem.total}; ad rem ${adRem.nulos} de ${adRem.total}`,
    adValorem.total === 37 && adValorem.nulos === 37 && adRem.total === 2 && adRem.nulos === 2);
}

function conferirTiposDeAliquota(classificacoes, igual, registrar) {
  const tipos = contagemPor(coluna(classificacoes, 'CLTR_TIPO_ALIQUOTA'));
  igual('C08', 'Textos distintos de tipo de alíquota', 6, Object.keys(tipos).length);
  const esperado = {
    'Padrão': 62, 'Sem alíquota': 82, 'Alíquotas Combinadas (Ad Valorem e Ad Rem)': 29,
    'Uniforme setorial': 8, 'Fixa': 7, 'Uniforme nacional (referência)': 5,
  };
  registrar('C09', 'Classificações por tipo de alíquota (62/82/29/8/7/5)', JSON.stringify(esperado),
    JSON.stringify(tipos), mesmoConjunto(esperado, tipos));
  igual('C10', 'Total de classificações tributárias', 193, classificacoes.linhas.length);
}

// ------------------------------------------------------------ escrita

const sha256 = (conteudo) => createHash('sha256').update(conteudo).digest('hex');

const nomeDoArquivo = (tabela) => `${tabela.toLowerCase()}.json`;

function serializarTabela(nome, dados, historico) {
  const procedencia = { ...ORIGEM, tabelaOrigem: nome, migracoesQueAlteram: historico.de(nome) };
  if (dados.observacao) procedencia.observacao = dados.observacao;
  const colunas = JSON.stringify(dados.colunas);
  const linhas = dados.linhas.map((l) => `    ${JSON.stringify(l)}`).join(',\n');
  return `{\n  "procedencia": ${JSON.stringify(procedencia)},\n  "colunas": ${colunas},\n  "linhas": [\n${linhas}\n  ]\n}\n`;
}

function gravarArquivos(saida, nomes) {
  mkdirSync(saida, { recursive: true });
  for (const [arquivo, conteudo] of nomes) writeFileSync(join(saida, arquivo), conteudo);
}

function montarArquivosDeTabelas(tabelas, historico) {
  return Object.entries(tabelas).map(([nome, dados]) => ({
    arquivo: nomeDoArquivo(nome),
    conteudo: serializarTabela(nome, dados, historico),
    linhas: dados.linhas.length,
  }));
}

/**
 * Remove os arquivos da geração anterior, listados no manifesto. Os arquivos de alíquotas mantidos
 * à mão na mesma pasta não constam do manifesto e são preservados.
 */
function removerJsonAnteriores(saida) {
  mkdirSync(saida, { recursive: true });
  const manifesto = join(saida, 'MANIFESTO.json');
  if (!existsSync(manifesto)) return;
  const anteriores = JSON.parse(readFileSync(manifesto, 'utf8')).arquivos.map((entrada) => entrada.arquivo);
  for (const nome of [...anteriores, 'MANIFESTO.json']) rmSync(join(saida, nome), { force: true });
}

function montarManifesto(arquivos) {
  return {
    versaoConjuntoDados: VERSAO_CONJUNTO_DADOS,
    geradoEm: new Date().toISOString(),
    origem: ORIGEM,
    arquivos: arquivos.map(({ arquivo, conteudo, linhas }) => ({
      arquivo,
      linhas,
      sha256: sha256(conteudo),
    })),
  };
}

// ------------------------------------------------------------ principal

function abrirBanco(caminho) {
  return new DatabaseSync(caminho, { enableForeignKeyConstraints: true });
}

function resumoDeExecucao(relatorio, opcoes, versaoSqlite, diagnostico, conferencias) {
  return {
    modo: opcoes.modo,
    versaoSqlite,
    scripts: relatorio.scripts,
    falhas: relatorio.falhas,
    verificacoes: relatorio.verificacoes,
    residuosBinarios: diagnostico.residuos,
    textosComExpoente: diagnostico.comExpoente,
    carimbosDeAplicacaoNeutralizados: diagnostico.carimbosNeutralizados,
    tiposEmColunasDecimais: diagnostico.tiposDecimais.filter((t) => Object.keys(t.tipos).some((k) => k !== 'real' && k !== 'null')),
    conferencias,
  };
}

function gerar(opcoes) {
  const scripts = listarScripts(join(opcoes.oficial, 'flyway', 'sql'));
  const pastaTemporaria = opcoes.banco ? null : mkdtempSync(join(tmpdir(), 'rtc-dados-'));
  const caminhoBanco = opcoes.banco ?? join(pastaTemporaria, 'calculadora.db');
  const db = abrirBanco(caminhoBanco);
  try {
    const historico = new HistoricoDeAlteracoes();
    const janela = { inicio: Date.now() };
    const relatorio = aplicarTodos(db, scripts, opcoes.modo, historico);
    janela.fim = Date.now();
    const { tabelas, diagnostico } = extrairTudo(db, janela);
    const versaoSqlite = db.prepare('SELECT sqlite_version() AS v').get().v;
    const conferencias = conferirEstadoFinal(tabelas);

    const arquivosTabelas = montarArquivosDeTabelas(tabelas, historico);
    const execucao = resumoDeExecucao(relatorio, opcoes, versaoSqlite, diagnostico, conferencias);
    const execucaoTexto = `${JSON.stringify(execucao, null, 2)}\n`;
    const arquivos = [...arquivosTabelas, { arquivo: 'execucao.json', conteudo: execucaoTexto, linhas: null }];

    removerJsonAnteriores(opcoes.saida);
    gravarArquivos(opcoes.saida, [
      ...arquivos.map((a) => [a.arquivo, a.conteudo]),
      ['MANIFESTO.json', `${JSON.stringify(montarManifesto(arquivos), null, 2)}\n`],
    ]);
    return execucao;
  } finally {
    db.close();
    if (pastaTemporaria) rmSync(pastaTemporaria, { recursive: true, force: true });
  }
}

function imprimirResumo(execucao, saida) {
  console.log(`SQLite ${execucao.versaoSqlite}, modo ${execucao.modo}; saída em ${saida}`);
  console.log(`Falhas ao aplicar: ${execucao.falhas.length}`);
  for (const f of execucao.falhas) console.log(`  ${f.script} instrução ${f.instrucao} (linha ${f.linha}): ${f.erro}`);
  console.log(`Resíduos binários: ${execucao.residuosBinarios.length}`);
  for (const c of execucao.conferencias) console.log(`${c.id} ${c.resultado}: ${c.descricao} -> ${c.obtido}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opcoes = lerArgumentos(process.argv.slice(2));
  imprimirResumo(gerar(opcoes), opcoes.saida);
}
