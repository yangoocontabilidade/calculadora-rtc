import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Decimal } from '../../../src/numerico/index.js';
import { TRIBUTOS, calcularCbsIbs, calcularImpostoSeletivo, valorImpostoSeletivo } from '../../../src/calculo/index.js';
import { montarMemoria } from '../../../src/calculo/memoria/index.js';
import { carregarRepositorio, normalizarItem } from '../auxiliares/item-do-corpus.js';

/*
 * Memórias de cálculo das saídas esperadas do repositório oficial, conferidas de ponta a ponta:
 * cálculo do tributo pelo motor, seguido da montagem da memória. O teste oficial exclui a memória
 * da comparação, portanto estes textos são oráculo fraco; ainda assim são o único registro do
 * texto produzido pelo original.
 */

const CBS_IBS = [
  ['CBS', TRIBUTOS.CBS],
  ['IBS_ESTADUAL', TRIBUTOS.IBS_ESTADUAL],
  ['IBS_MUNICIPAL', TRIBUTOS.IBS_MUNICIPAL],
];

const lerJson = (texto) =>
  JSON.parse(texto, (_chave, valor, contexto) => (typeof valor === 'number' ? Decimal.de(contexto.source) : valor));

function aliquotaDoImpostoSeletivo(item) {
  const nominais = item.aliquotasNominais?.impostoSeletivo ?? null;
  if (nominais === null) return null;
  return { aliquotaAdValorem: nominais.adValorem ?? null, aliquotaAdRem: nominais.adRem ?? null };
}

function calcularImposto(dados, item, data) {
  const aliquotaImpostoSeletivo = aliquotaDoImpostoSeletivo(item);
  if (item.impostoSeletivo === null || aliquotaImpostoSeletivo === null) return null;
  const classificacao = dados.buscarClassificacaoTributariaImpostoSeletivo(item.impostoSeletivo.cClassTrib, data);
  const vinculo = dados.buscarTratamentoClassificacao(classificacao.id, data);
  const resultado = calcularImpostoSeletivo({ item, dados, tratamentoClassificacao: vinculo, aliquotaImpostoSeletivo });
  return { vinculo, resultado };
}

/**
 * O vínculo da classificação do item é o da memória. Na desoneração ele também é o vínculo de
 * desoneração, e o cálculo usa o vínculo da tributação regular.
 */
function vinculosCbsIbs(dados, item, data) {
  const doItem = dados.buscarTratamentoClassificacao(dados.buscarClassificacaoTributariaCbsIbs(item.cClassTrib, data).id, data);
  if (!doItem.inExigeGrupoDesoneracao) return { daMemoria: doItem, doCalculo: doItem, temTributacaoRegular: false };
  const regular = dados.buscarClassificacaoTributariaCbsIbs(item.tributacaoRegular.cClassTrib, data);
  return { daMemoria: doItem, doCalculo: dados.buscarTratamentoClassificacao(regular.id, data), temTributacaoRegular: true };
}

/** Memórias do item por tributo, na ordem do original: Imposto Seletivo antes de CBS e IBS. */
async function memoriasDoItem({ bruto, data, uf, municipio }) {
  const dados = await carregarRepositorio();
  const item = normalizarItem(bruto);
  const memorias = {};

  const imposto = calcularImposto(dados, item, data);
  memorias.IS = imposto === null
    ? null
    : montarMemoria({ tributo: TRIBUTOS.IS, vinculo: imposto.vinculo, resultado: imposto.resultado, data, dados });

  const vinculos = vinculosCbsIbs(dados, item, data);
  const contexto = {
    item,
    dados,
    data,
    tratamentoClassificacao: vinculos.doCalculo,
    temTributacaoRegular: vinculos.temTributacaoRegular,
    impostoSeletivoCalculado: valorImpostoSeletivo(imposto?.resultado.saida ?? null),
    tpEnteGov: null,
    pRedutorCompraGov: dados.buscarValorRedutorCompraGovernamental(null, data),
  };
  const localidade = {
    CBS: { codigoUf: null, codigoMunicipio: null },
    IBS_ESTADUAL: { codigoUf: dados.buscarCodigoUf(uf), codigoMunicipio: null },
    IBS_MUNICIPAL: { codigoUf: null, codigoMunicipio: municipio },
  };
  for (const [nome, tributo] of CBS_IBS) {
    const resultado = calcularCbsIbs({ ...contexto, tributo, ...localidade[nome] });
    memorias[nome] = montarMemoria({ tributo, vinculo: vinculos.daMemoria, resultado, data, dados });
  }
  return memorias;
}

const VARIOS_ITENS = { data: '2027-01-01', uf: 'AC', municipio: 1200013 };

const NOMINAIS_COM_IS = '{"cbs":8.4,"ibsEstadual":0.05,"ibsMunicipal":0.05,"impostoSeletivo":{"adValorem":13,"adRem":21.3}}';
const NOMINAIS_SEM_IS = '{"cbs":8.4,"ibsEstadual":0.05,"ibsMunicipal":0.05}';
const IS_DO_ITEM = '{"cst":"000","baseCalculo":200,"quantidade":1,"unidade":"VN","impostoInformado":0,"cClassTrib":"000001"}';

const itemVarios = (numero, ncm, nbs, cst, cClassTrib, nominais, extra = '') =>
  lerJson(
    `{"numero":${numero},"ncm":${JSON.stringify(ncm)},"nbs":${JSON.stringify(nbs)},"quantidade":200,"unidade":"VN",` +
      `"cst":"${cst}","baseCalculo":200,"cClassTrib":"${cClassTrib}","impostoSeletivo":${IS_DO_ITEM},` +
      `"aliquotasNominais":${nominais}${extra}}`,
  );

const MEMORIA_IS_412 =
  'Operação de consumo sujeita à tributação pelo Imposto Seletivo, com enquadramento legal em Art. 412, I, ' +
  'tributada conforme Tributação pelo Imposto Seletivo - Com Cálculo. A base de cálculo utilizada é de R$ 200, ' +
  'com alíquota ad valorem de 13.000000%. A alíquota ad rem é de 21.3.';

const consumo = (norma, tratamento, resto) =>
  `Operação de consumo com enquadramento legal em ${norma}, tributada conforme ${tratamento}. A base de cálculo utilizada é de R$ ${resto}`;

const porTributo = (cbs, ibs) => ({ CBS: cbs, IBS_ESTADUAL: ibs, IBS_MUNICIPAL: ibs });

const SEM_ALIQUOTA = 'sendo que esta operação não possui alíquota.';

/** Itens do teste de regressão de vários itens (saída esperada `Teste_Varios_Itens.json`). */
const CASOS_VARIOS_ITENS = [
  {
    nome: 'item 1: IS com ad rem na escala da entrada e base de CBS e IBS acrescida do IS',
    bruto: itemVarios(1, '24021000', null, '000', '000001', NOMINAIS_COM_IS),
    esperado: {
      IS: MEMORIA_IS_412,
      ...porTributo(
        consumo('LC 214/2025', 'Tributação integral', '247.30000000, com alíquota de 8.400000%.'),
        consumo('LC 214/2025', 'Tributação integral', '247.30000000, com alíquota de 0.050000%.'),
      ),
    },
  },
  {
    nome: 'item 3: sem IS, tributação integral',
    bruto: itemVarios(3, null, '114109000', '000', '000002', NOMINAIS_SEM_IS),
    esperado: {
      IS: null,
      ...porTributo(
        consumo('Art. 11, VIII', 'Tributação integral', '200.00000000, com alíquota de 8.400000%.'),
        consumo('Art. 11, VIII', 'Tributação integral', '200.00000000, com alíquota de 0.050000%.'),
      ),
    },
  },
  {
    nome: 'item 13: percentual de redução em escala 6',
    bruto: itemVarios(13, null, '114109000', '011', '011001', NOMINAIS_SEM_IS),
    esperado: {
      IS: null,
      ...porTributo(
        consumo(
          'Art. 236',
          'Tributação com alíquotas uniformes reduzidas em 60%',
          '200.00000000, com alíquota de 8.400000%, sendo que esse regime define uma redução de 60.000000% na alíquota.',
        ),
        consumo(
          'Art. 236',
          'Tributação com alíquotas uniformes reduzidas em 60%',
          '200.00000000, com alíquota de 0.050000%, sendo que esse regime define uma redução de 60.000000% na alíquota.',
        ),
      ),
    },
  },
  {
    nome: 'item 219: diferimento',
    bruto: itemVarios(219, '24021000', null, '510', '510001', NOMINAIS_COM_IS),
    esperado: {
      IS: MEMORIA_IS_412,
      ...porTributo(
        consumo('Art. 28, § 1º', 'Diferimento', `247.30000000, ${SEM_ALIQUOTA}`),
        consumo('Art. 28, § 1º', 'Diferimento', `247.30000000, ${SEM_ALIQUOTA}`),
      ),
    },
  },
  {
    nome: 'item 221: diferimento com redução, IS informado sem alíquota aplicável',
    bruto: itemVarios(221, '31010000', null, '515', '515001', NOMINAIS_SEM_IS),
    esperado: {
      IS: null,
      ...porTributo(
        consumo('Art. 138, § 2º', 'Diferimento com redução de alíquota', `200.00000000, ${SEM_ALIQUOTA}`),
        consumo('Art. 138, § 2º', 'Diferimento com redução de alíquota', `200.00000000, ${SEM_ALIQUOTA}`),
      ),
    },
  },
  {
    nome: 'item 225: suspensão, memória pelo vínculo de desoneração e não pelo da tributação regular',
    bruto: itemVarios(225, '24021000', null, '550', '550001', NOMINAIS_COM_IS, ',"tributacaoRegular":{"cst":"200","cClassTrib":"200025"}'),
    esperado: {
      IS: MEMORIA_IS_412,
      ...porTributo(
        consumo('Art. 82', 'Suspensão', `247.30000000, ${SEM_ALIQUOTA}`),
        consumo('Art. 82', 'Suspensão', `247.30000000, ${SEM_ALIQUOTA}`),
      ),
    },
  },
];

describe('memória de cálculo: saídas esperadas do teste de vários itens', () => {
  for (const caso of CASOS_VARIOS_ITENS) {
    test(caso.nome, async () => {
      const memorias = await memoriasDoItem({ ...VARIOS_ITENS, bruto: caso.bruto });
      assert.deepEqual(memorias, caso.esperado);
    });
  }
});

const PASTA_COMPRAS = new URL('../../corpus/entradas/compras-governamentais/testes/', import.meta.url);
const CENARIOS_COMPRAS = ['cenario_01_uniao', 'cenario_02_estado', 'cenario_03_distrito_federal', 'cenario_04_municipio', 'cenario_05_consorcio', 'cenario_06_comite_gestor'];
const SAIDAS_COMPRAS = ['output_regime_geral', 'output_observabilidade'];
const GRUPO_DO_TRIBUTO = { CBS: 'gCBS', IBS_ESTADUAL: 'gIBSUF', IBS_MUNICIPAL: 'gIBSMun' };

async function memoriasEsperadas(cenario, saida) {
  const texto = await readFile(new URL(`${cenario}_${saida}.json`, PASTA_COMPRAS), 'utf8');
  const grupo = JSON.parse(texto).objetos[0].tribCalc.IBSCBS.gIBSCBS;
  return Object.fromEntries(Object.entries(GRUPO_DO_TRIBUTO).map(([nome, chave]) => [nome, grupo[chave].memoriaCalculo]));
}

/*
 * A memória é montada logo após o cálculo de cada tributo, antes dos ajustes da compra
 * governamental, e alíquota e base dos tributos não dependem do ente; por isso o cálculo aqui
 * dispensa o grupo de compra governamental.
 */
describe('memória de cálculo: saídas esperadas das compras governamentais do corpus', () => {
  for (const cenario of CENARIOS_COMPRAS) {
    test(cenario, async () => {
      const entrada = lerJson(await readFile(new URL(`${cenario}_input.json`, PASTA_COMPRAS), 'utf8'));
      const memorias = await memoriasDoItem({
        bruto: entrada.itens[0],
        data: entrada.dhFatoGerador.slice(0, 10),
        uf: entrada.uf,
        municipio: Number(entrada.municipio.paraInteiro()),
      });
      delete memorias.IS;
      for (const saida of SAIDAS_COMPRAS) {
        assert.deepEqual(memorias, await memoriasEsperadas(cenario, saida), saida);
      }
    });
  }
});
