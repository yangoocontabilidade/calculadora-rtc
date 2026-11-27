import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Decimal, formatarAliquota, formatarMoeda } from '../../src/numerico/index.js';
import { calcularEntradaDoCorpus } from './auxiliares/item-do-corpus.js';

/*
 * Confere o cálculo de um tributo contra os valores esperados literais do corpus: literais de
 * cálculo de item, de um único item sem compra governamental, com oráculo forte e testes ativos.
 * A entrada é montada por um auxiliar que reproduz só parte da preparação do item.
 */

const corpus = JSON.parse(await readFile(new URL('../corpus/literais.json', import.meta.url), 'utf8'));

const SAIDA_DO_TRIBUTO = { CBS: 'cbs', IBS_UF: 'ibsEstadual', IBS_MUN: 'ibsMunicipal' };

/** Campos do literal que leem a saída de CBS ou IBS: caminho na saída e formato de apresentação. */
const CAMPOS_DE_CBS_IBS = {
  pCBS: [['aliquota'], 'aliquota'],
  pIBSUF: [['aliquota'], 'aliquota'],
  pIBSMun: [['aliquota'], 'aliquota'],
  vCBS: [['tributoDevido'], 'moeda'],
  vIBSUF: [['tributoDevido'], 'moeda'],
  vIBSMun: [['tributoDevido'], 'moeda'],
  'gRed.pRedAliq': [['grupoReducao', 'pRedAliq'], 'aliquota'],
  'gRed.pAliqEfet': [['grupoReducao', 'pAliqEfet'], 'aliquota'],
  'gTribRegular.pAliqEfetRegCBS': [['tributacaoRegular', 'aliquotaEfetiva'], 'aliquota'],
  'gTribRegular.pAliqEfetRegIBSUF': [['tributacaoRegular', 'aliquotaEfetiva'], 'aliquota'],
  'gTribRegular.pAliqEfetRegIBSMun': [['tributacaoRegular', 'aliquotaEfetiva'], 'aliquota'],
  'gTribRegular.vTribRegCBS': [['tributacaoRegular', 'tributoDevido'], 'moeda'],
  'gTribRegular.vTribRegIBSUF': [['tributacaoRegular', 'tributoDevido'], 'moeda'],
  'gTribRegular.vTribRegIBSMun': [['tributacaoRegular', 'tributoDevido'], 'moeda'],
};

const CAMPOS_DO_IMPOSTO_SELETIVO = {
  'IS.vBCIS': ['vBCIS', 'moeda'],
  'IS.pIS': ['pIS', 'aliquota'],
  'IS.pISEspec': ['pISEspec', 'aliquota'],
  'IS.vIS': ['vIS', 'moeda'],
};

const lerCaminho = (objeto, caminho) => caminho.reduce((atual, chave) => atual?.[chave] ?? null, objeto);

const apresentavel = (valor, formato) => (valor === null ? { ausente: true } : { valor, formato });

/** Valor que o literal confere no resultado do item, ou indefinido se o campo não é conferido. */
function valorDoLiteral(literal, resultado) {
  const saida = resultado[SAIDA_DO_TRIBUTO[literal.tributo]]?.saida ?? null;
  if (literal.campo === 'vBC') {
    const primeira = [resultado.cbs, resultado.ibsEstadual, resultado.ibsMunicipal].find((r) => r !== null);
    return apresentavel(primeira.saida.baseCalculo, 'moeda');
  }
  if (literal.campo === 'gRed') return { ausente: saida.grupoReducao === null };
  if (literal.campo === 'IS') return { ausente: resultado.impostoSeletivo === null };
  if (literal.campo in CAMPOS_DO_IMPOSTO_SELETIVO) {
    const [campo, formato] = CAMPOS_DO_IMPOSTO_SELETIVO[literal.campo];
    return apresentavel(resultado.impostoSeletivo.saida[campo], formato);
  }
  if (literal.campo in CAMPOS_DE_CBS_IBS) {
    const [caminho, formato] = CAMPOS_DE_CBS_IBS[literal.campo];
    return apresentavel(lerCaminho(saida, caminho), formato);
  }
  return undefined;
}

const FORMATADORES = { moeda: formatarMoeda, aliquota: formatarAliquota };

/** Valor como a serialização o apresenta, levado à escala do literal (empate para o par). */
function apresentar({ valor, formato }, escala) {
  return Decimal.de(FORMATADORES[formato](valor)).arredondar(escala).paraTextoPlano();
}

const calculos = new Map();
function calcularUmaVez(arquivo) {
  if (!calculos.has(arquivo)) calculos.set(arquivo, calcularEntradaDoCorpus(arquivo));
  return calculos.get(arquivo);
}

/** Os literais do teste de base consistente alteram a entrada (bases do item e do imposto). */
const alteraAEntrada = (literal) => /base do item .*base do IS/.test(literal.cenario);

const candidatos = corpus.literais.filter(
  (literal) => literal.tabela === 'A' && literal.entrada_copia?.startsWith('entradas/Teste_') === true,
);
const conferidos = candidatos.filter((l) => !l.oraculo_fraco && !l.desativado && !alteraAEntrada(l));
const nomeDoArquivo = (literal) => literal.entrada_copia.replace('entradas/', '');

/** Causas conhecidas de falha, por identificador do literal. */
const FALHAS_CONHECIDAS = new Map();

describe('conformidade com os literais do corpus (um tributo, um item, sem compra governamental)', () => {
  for (const literal of conferidos) {
    const rotulo = `${literal.id} ${nomeDoArquivo(literal)} ${literal.tributo} ${literal.campo} = ${literal.valor_esperado}`;
    const opcoes = FALHAS_CONHECIDAS.has(literal.id) ? { todo: FALHAS_CONHECIDAS.get(literal.id) } : {};
    test(rotulo, opcoes, async () => {
      const obtido = valorDoLiteral(literal, await calcularUmaVez(nomeDoArquivo(literal)));
      assert.notEqual(obtido, undefined, `o campo ${literal.campo} não tem correspondência no resultado`);
      if (literal.tipo_comparacao === 'nulo') {
        assert.equal(obtido.ausente, true, 'o campo deveria estar ausente');
        return;
      }
      assert.notEqual(obtido.ausente, true, 'o campo está ausente no resultado');
      assert.equal(apresentar(obtido, literal.escala), literal.valor_esperado);
    });
  }

  test('cobertura: literais conferidos e motivos dos demais', () => {
    const naoConferidos = candidatos.filter((l) => !conferidos.includes(l));
    const contar = (predicado) => naoConferidos.filter(predicado).length;
    assert.equal(candidatos.length, 261);
    assert.equal(conferidos.length, 178);
    assert.equal(contar((l) => l.desativado), 17);
    assert.equal(contar((l) => !l.desativado && l.oraculo_fraco), 59);
    assert.equal(contar(alteraAEntrada), 7);
  });
});
