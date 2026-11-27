import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Decimal } from '../../src/numerico/index.js';
import { respostaDeCorpoIlegivel } from '../../src/erros/index.js';
import { ErroLeituraEntrada, calcularTributos, lerOperacaoJson } from '../../src/operacao/index.js';
import {
  carregarRepositorio,
  lerArquivoOficial,
  lerEntradaDoCorpus,
  lerLiterais,
  oficialDisponivel,
} from './auxiliares/ambiente.js';
import { serializarResultado } from '../../src/contrato/index.js';
import { lerCaminho } from './auxiliares/arvore-roc.js';

/*
 * Conformidade da operação inteira com os literais do corpus que dizem respeito ao cálculo da
 * operação (tabelas A, B e C), excluídos os oráculos fracos e os testes desativados. O valor
 * obtido é apresentado como a serialização do original (moeda, alíquota ou quantidade) e
 * comparado ao texto do literal.
 */

const TABELAS_DA_OPERACAO = new Set(['A', 'B', 'C']);
const todos = await lerLiterais();
const literais = todos.filter((l) => TABELAS_DA_OPERACAO.has(l.tabela) && !l.oraculo_fraco && !l.desativado);

const GRUPO_DO_TRIBUTO = { CBS: 'gCBS', IBS_UF: 'gIBSUF', IBS_MUN: 'gIBSMun' };
const PREFIXO_DO_ITEM = 'objetos[0].tribCalc';
const PREFIXO_DO_GRUPO = `${PREFIXO_DO_ITEM}.IBSCBS.gIBSCBS`;

/** Caminho do campo do literal no resultado da operação. */
function caminhoDoLiteral(literal) {
  const { campo, tributo } = literal;
  if (/^(oper|objetos|total)[.[]/.test(campo)) return campo;
  if (campo === 'IS' || campo.startsWith('IS.') || campo.startsWith('IBSCBS.')) return `${PREFIXO_DO_ITEM}.${campo}`;
  if (campo === 'vBC') return `${PREFIXO_DO_GRUPO}.vBC`;
  if (campo.startsWith('gTribRegular.')) return `${PREFIXO_DO_GRUPO}.${campo}`;
  return `${PREFIXO_DO_GRUPO}.${GRUPO_DO_TRIBUTO[tributo]}.${campo}`;
}

/** Cenários que alteram as bases da entrada copiada: "base do item X; base do IS Y; imposto informado Z". */
const CENARIO_DE_BASES = /base do item ([\d.]+|nula); base do IS ([\d.]+|nula); imposto informado ([\d.]+|nulo)/;

function valorDoCenario(texto) {
  return texto === 'nula' || texto === 'nulo' ? null : Decimal.de(texto);
}

function alterarBases(operacao, cenario) {
  const [, base, baseIs, imposto] = CENARIO_DE_BASES.exec(cenario);
  const [item] = operacao.itens;
  item.baseCalculo = valorDoCenario(base);
  item.impostoSeletivo.baseCalculo = valorDoCenario(baseIs);
  item.impostoSeletivo.impostoInformado = valorDoCenario(imposto);
  return operacao;
}

const chaveDaEntrada = (literal) =>
  `${literal.entrada_copia ?? literal.entrada_oficial}|${CENARIO_DE_BASES.test(literal.cenario) ? literal.cenario : ''}`;

async function lerEntrada(literal) {
  const operacao = literal.entrada_copia
    ? await lerEntradaDoCorpus(literal.entrada_copia)
    : lerOperacaoJson(await lerArquivoOficial(literal.entrada_oficial));
  return CENARIO_DE_BASES.test(literal.cenario) ? alterarBases(operacao, literal.cenario) : operacao;
}

const calculos = new Map();
function calcularUmaVez(literal) {
  const chave = chaveDaEntrada(literal);
  if (!calculos.has(chave)) {
    calculos.set(
      chave,
      Promise.all([carregarRepositorio(), lerEntrada(literal)]).then(([dados, operacao]) => {
        const resultado = calcularTributos(operacao, { dados });
        return { resultado, arvore: serializarResultado(resultado) };
      }),
    );
  }
  return calculos.get(chave);
}

const casasDecimais = (texto) => (texto.includes('.') ? texto.length - texto.indexOf('.') - 1 : 0);

/**
 * Comparação arredondada do original: o valor é levado à escala do literal. Quando o literal tem
 * mais casas que a apresentação do campo, o teste original lia o valor do objeto de domínio, sem
 * serialização, e é esse valor que se arredonda.
 */
function apresentarArredondado(textoFormatado, valorDeDominio, escala) {
  const origem = escala > casasDecimais(textoFormatado) ? valorDeDominio : Decimal.de(textoFormatado);
  return origem.arredondar(escala).paraTextoPlano();
}

async function conferirStatus(literal) {
  const texto = await readFile(fileURLToPath(new URL(`../corpus/${literal.entrada_copia}`, import.meta.url)), 'utf8');
  let erro;
  try {
    lerOperacaoJson(texto);
  } catch (capturado) {
    erro = capturado;
  }
  assert.ok(erro instanceof ErroLeituraEntrada, 'a leitura da entrada deveria falhar');
  const { status } = respostaDeCorpoIlegivel(erro.message, { baseUrl: '', instante: '2026-01-01T00:00:00Z' });
  assert.match(String(status), /^4\d\d$/);
}

async function conferir(literal) {
  if (literal.tipo_comparacao === 'status_http') return conferirStatus(literal);
  const { resultado, arvore } = await calcularUmaVez(literal);
  const caminho = caminhoDoLiteral(literal);
  const obtido = lerCaminho(arvore, caminho);
  if (literal.tipo_comparacao === 'nulo') {
    const pai = caminho.slice(0, caminho.lastIndexOf('.'));
    assert.notEqual(lerCaminho(arvore, pai), undefined, `${pai} deveria existir`);
    assert.equal(obtido, undefined, `${caminho} deveria estar ausente`);
    return;
  }
  assert.notEqual(obtido, undefined, `${caminho} está ausente no resultado`);
  if (literal.tipo_comparacao === 'numerica_arredondada') {
    const valor = apresentarArredondado(obtido, lerCaminho(resultado, caminho), literal.escala);
    assert.equal(valor, literal.valor_esperado);
    return;
  }
  assert.equal(String(obtido), literal.valor_esperado);
}

/** Falhas conhecidas por identificador do literal, com a causa. Vazio: nenhuma falha. */
const FALHAS_CONHECIDAS = new Map();

const precisaDoOficial = (literal) => literal.entrada_copia === null;

describe('conformidade da operação com os literais do corpus (tabelas A, B e C)', () => {
  for (const literal of literais) {
    const rotulo = `${literal.id} [${literal.tabela}] ${literal.campo} = ${literal.valor_esperado}`;
    const opcoes = {};
    if (FALHAS_CONHECIDAS.has(literal.id)) opcoes.todo = FALHAS_CONHECIDAS.get(literal.id);
    if (precisaDoOficial(literal) && !oficialDisponivel()) opcoes.skip = 'projeto oficial indisponível';
    test(rotulo, opcoes, () => conferir(literal));
  }

  test('cobertura: literais por tabela', () => {
    const contar = (tabela) => literais.filter((l) => l.tabela === tabela).length;
    assert.deepEqual({ A: contar('A'), B: contar('B'), C: contar('C') }, { A: 185, B: 342, C: 22 });
    const foraDaOperacao = todos.filter((l) => !TABELAS_DA_OPERACAO.has(l.tabela) && !l.oraculo_fraco && !l.desativado);
    assert.equal(foraDaOperacao.length, 66 + 48 + 80);
  });
});
