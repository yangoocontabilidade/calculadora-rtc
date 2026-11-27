import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularTributos, lerOperacaoJson } from '../../src/operacao/index.js';
import { carregarRepositorio, lerArquivoOficial, oficialDisponivel } from './auxiliares/ambiente.js';
import { serializarResultado } from '../../src/contrato/index.js';
import { compararArvores } from './auxiliares/arvore-roc.js';

/*
 * Regressão de 262 itens do projeto oficial: entrada e gabarito lidos diretamente do repositório
 * oficial, sem cópia. A comparação é campo a campo sobre os valores apresentados (moeda com duas
 * casas, alíquota de duas a quatro, quantidade), excluídos os campos que o teste original exclui.
 */

const ENTRADA = 'src/test/resources/entradas/calculoscorretos/varios_itens/Teste_Varios_Itens.json';
const GABARITO = 'src/test/resources/saidas/Teste_Varios_Itens.json';
const CAMPOS_EXCLUIDOS = new Set(['memoriaCalculo', 'calculoSimulado']);
const QUANTIDADE_DE_ITENS = 262;

/** Diferenças conhecidas por índice do objeto no gabarito, com a causa. Vazio: nenhuma. */
const FALHAS_CONHECIDAS = new Map();

const disponivel = oficialDisponivel();

async function executar() {
  const [dados, textoEntrada, textoGabarito] = await Promise.all([
    carregarRepositorio(),
    lerArquivoOficial(ENTRADA),
    lerArquivoOficial(GABARITO),
  ]);
  const resultado = calcularTributos(lerOperacaoJson(textoEntrada), { dados });
  return { esperado: JSON.parse(textoGabarito), obtido: serializarResultado(resultado) };
}

const execucao = disponivel ? executar() : null;

describe('regressão de 262 itens contra o gabarito oficial', { skip: disponivel ? false : 'projeto oficial indisponível' }, () => {
  test('quantidade de objetos e ausência de oper', async () => {
    const { esperado, obtido } = await execucao;
    assert.equal(esperado.objetos.length, QUANTIDADE_DE_ITENS);
    assert.equal(obtido.objetos.length, QUANTIDADE_DE_ITENS);
    assert.equal(obtido.oper, undefined);
  });

  for (let indice = 0; indice < QUANTIDADE_DE_ITENS; indice += 1) {
    const opcoes = FALHAS_CONHECIDAS.has(indice) ? { todo: FALHAS_CONHECIDAS.get(indice) } : {};
    test(`objetos[${indice}]`, opcoes, async () => {
      const { esperado, obtido } = await execucao;
      const { diferencas } = compararArvores(esperado.objetos[indice], obtido.objetos[indice], CAMPOS_EXCLUIDOS, `$.objetos[${indice}]`);
      assert.deepEqual(diferencas, []);
    });
  }

  test('totais', async () => {
    const { esperado, obtido } = await execucao;
    assert.deepEqual(compararArvores(esperado.total, obtido.total, CAMPOS_EXCLUIDOS, '$.total').diferencas, []);
  });

  test('contagem de campos comparados', async (contexto) => {
    const { esperado, obtido } = await execucao;
    const { comparados, iguais, diferencas } = compararArvores(esperado, obtido, CAMPOS_EXCLUIDOS);
    contexto.diagnostic(`campos comparados ${comparados}, iguais ${iguais}, diferentes ${diferencas.length}`);
    assert.equal(comparados, 5056);
    assert.equal(iguais, comparados);
  });
});
