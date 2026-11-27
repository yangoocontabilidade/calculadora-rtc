import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal, ErroSerializacao, lerJsonDecimal } from '../../src/numerico/index.js';
import { paraRespostaDeErro } from '../../src/erros/index.js';
import {
  avisoDeDadosSimuladosDoPedagio,
  calcularPedagioDaEntrada,
  lerPedagioJson,
  resultadoDoPedagioParaJson,
} from '../../src/pedagio/index.js';
import { carregarRepositorio, lerArquivoOficial, lerLiterais, oficialDisponivel } from '../operacao/auxiliares/ambiente.js';
import { capturarErro } from '../operacao/auxiliares/cenarios.js';

const dados = await carregarRepositorio();
const OPCOES_RESPOSTA = { baseUrl: 'http://localhost:8080', instante: '2026-01-01T00:00:00Z' };
const disponivel = oficialDisponivel();

const ENTRADA_OFICIAL = 'src/test/resources/entradas/pedagio/entrada.json';
const CAMPOS_DO_TOTAL = /^(cbsTotal|ibsEstadualTotal|ibsMunicipalTotal)\./;

const ler = (arvore, caminho) =>
  caminho
    .replace(/\[(\d+)]/g, '.$1')
    .split('.')
    .reduce((atual, chave) => (atual === null || atual === undefined ? undefined : atual[chave]), arvore);

function pedagio(campos = {}, trechos = [{ numero: 1, uf: 'AC', municipio: 1200013, extensao: '10' }]) {
  return {
    dataHoraEmissao: '2026-06-03T03:00:00-03:00',
    ufMunicipioOrigem: 'AC',
    codigoMunicipioOrigem: 1200013,
    cst: '000',
    cClassTrib: '000002',
    baseCalculo: '200',
    trechos,
    ...campos,
  };
}

const resposta = (funcao) => paraRespostaDeErro(capturarErro(funcao), OPCOES_RESPOSTA);

describe('pedágio contra o teste oficial de controlador', { skip: disponivel ? false : 'projeto oficial indisponível' }, () => {
  test('os 58 literais da tabela E conferem no JSON da resposta', async () => {
    const { resultado } = calcularPedagioDaEntrada(lerPedagioJson(await lerArquivoOficial(ENTRADA_OFICIAL)), { dados });
    const corpo = lerJsonDecimal(resultadoDoPedagioParaJson(resultado));
    const literais = (await lerLiterais()).filter((literal) => literal.tabela === 'E');
    assert.equal(literais.length, 58);
    const diferentes = literais
      .filter((literal) => {
        const caminho = CAMPOS_DO_TOTAL.test(literal.campo) ? `total.${literal.campo}` : literal.campo;
        const obtido = ler(corpo, caminho);
        return obtido === undefined || Decimal.de(obtido).comparar(Decimal.de(literal.valor_esperado)) !== 0;
      })
      .map((literal) => literal.id);
    assert.deepEqual(diferentes, []);
  });

  test('sem aviso de dados simulados antes de 2027', async () => {
    const { avisoDadosSimulados } = calcularPedagioDaEntrada(lerPedagioJson(await lerArquivoOficial(ENTRADA_OFICIAL)), { dados });
    assert.equal(avisoDadosSimulados, null);
  });
});

describe('testes oficiais de validação do pedágio', { skip: disponivel ? false : 'projeto oficial indisponível' }, () => {
  const CASOS = [
    ['Teste_pedagio_validacao_1_NumeroDuplicado', 400, 'Campo inválido'],
    ['Teste_pedagio_validacao_2_NumeroZero', 400, 'Campos inválidos.'],
    ['Teste_pedagio_validacao_3_NumeroNegativo', 400, 'Campos inválidos.'],
    ['Teste_pedagio_validacao_4_OrigemUfMunicipioDivergentes', 422, 'Município não pertencente à UF'],
    ['Teste_pedagio_validacao_5_TrechoUfMunicipioDivergentes', 422, 'Município não pertencente à UF'],
    ['Teste_pedagio_validacao_6_OrigemMunicipioInvalido', 404, 'Município não encontrado'],
    ['Teste_pedagio_validacao_7_TrechoMunicipioInvalido', 404, 'Município não encontrado'],
  ];
  for (const [nome, status, titulo] of CASOS) {
    test(nome, async () => {
      const texto = await lerArquivoOficial(`src/test/resources/entradas/validacoes/pedagio/${nome}.json`);
      const r = resposta(() => calcularPedagioDaEntrada(lerPedagioJson(texto), { dados }));
      assert.equal(r.title, titulo);
      assert.ok(r.status >= 400 && r.status < 500);
      assert.equal(r.status, status);
    });
  }
});

describe('regras do pedágio', () => {
  test('trechos em ordem de número e extensão total como soma exata', () => {
    const { resultado } = calcularPedagioDaEntrada(
      pedagio({}, [
        { numero: 3, uf: 'AC', municipio: 1200013, extensao: '1.5' },
        { numero: 1, uf: 'AC', municipio: 1200013, extensao: '1' },
        { numero: 2, uf: 'AC', municipio: 1200013, extensao: '0.50' },
      ]),
      { dados },
    );
    assert.deepEqual(resultado.trechos.map(({ numero }) => numero), [1, 2, 3]);
    assert.equal(resultado.extensaoTotal.paraTexto(), '3.00');
  });

  test('alíquota efetiva arredondada a 8 casas por trecho; o total soma os valores de escala 8', () => {
    const trechos = [1, 2, 3].map((numero) => ({ numero, uf: 'AC', municipio: 1200013, extensao: '1' }));
    const { resultado } = calcularPedagioDaEntrada(pedagio({ baseCalculo: '1000' }, trechos), { dados });
    assert.equal(resultado.trechos[0].cbs.aliquotaEfetiva.paraTexto(), '0.300000');
    assert.equal(resultado.trechos[0].cbs.tributoCalculado.paraTexto(), '3.00000000');
    const corpo = lerJsonDecimal(resultadoDoPedagioParaJson(resultado));
    assert.equal(corpo.total.cbsTotal.valorTributo, '9.00');
  });

  test('número de trecho repetido', () => {
    const trechos = [1, 1].map((numero) => ({ numero, uf: 'AC', municipio: 1200013, extensao: '1' }));
    const r = resposta(() => calcularPedagioDaEntrada(pedagio({}, trechos), { dados }));
    assert.equal(r.status, 400);
    assert.equal(r.detail, 'Número de trecho duplicado: 1');
  });

  test('extensão total zero interrompe com erro interno', () => {
    const r = resposta(() => calcularPedagioDaEntrada(pedagio({}, [{ numero: 1, uf: 'AC', municipio: 1200013, extensao: '0' }]), { dados }));
    assert.equal(r.status, 500);
  });

  test('extensão negativa: o trecho pode ficar negativo, mas o total é sempre base vezes alíquota', () => {
    const trechos = [
      { numero: 1, uf: 'AC', municipio: 1200013, extensao: '-3' },
      { numero: 2, uf: 'AC', municipio: 1200013, extensao: '1' },
    ];
    const { resultado } = calcularPedagioDaEntrada(pedagio({}, trechos), { dados });
    assert.equal(resultado.trechos[1].cbs.tributoCalculado.paraTexto(), '-0.90000000');
    assert.equal(resultado.total.cbsTotal.valorTributo.paraTexto(), '1.80000000');
    assert.match(resultadoDoPedagioParaJson(resultado), /"cbsTotal":{"baseCalculo":"200.00","valorApurado":"1.80"/);
  });

  test('total negativo é rejeitado na escrita da resposta', () => {
    const { resultado } = calcularPedagioDaEntrada(pedagio(), { dados });
    resultado.total.cbsTotal.valorTributo = Decimal.de('-0.01');
    assert.throws(() => resultadoDoPedagioParaJson(resultado), ErroSerializacao);
  });

  test('aviso de dados simulados a partir de 2027 e deslocamento zero escrito como Z', () => {
    assert.equal(avisoDeDadosSimuladosDoPedagio({ dataHoraEmissao: '2027-01-01T00:00:00-03:00' }), 1);
    assert.equal(avisoDeDadosSimuladosDoPedagio({ dataHoraEmissao: '2026-12-31T23:59:59-03:00' }), null);
    const { resultado } = calcularPedagioDaEntrada(pedagio({ dataHoraEmissao: '2026-06-03T12:00:00-00:00' }), { dados });
    assert.match(resultadoDoPedagioParaJson(resultado), /"dataHoraEmissao":"2026-06-03T12:00:00Z"/);
  });

  test('a partir de 2027 o pedágio usa as alíquotas gerais da calculadora', () => {
    const { resultado, aliquotasAplicadas } = calcularPedagioDaEntrada(pedagio({ dataHoraEmissao: '2027-01-01T00:00:00-03:00' }), { dados });
    assert.equal(resultado.trechos[0].cbs.aliquota.paraTextoPlano(), '11.200000');
    assert.equal(resultado.trechos[0].ibsEstadual.aliquota.paraTextoPlano(), '0.050000');
    assert.equal(aliquotasAplicadas[0].numero, 1);
    assert.equal(aliquotasAplicadas[0].cbs.situacao, 'PROJECAO');
    assert.equal(aliquotasAplicadas[0].ibsMunicipal.situacao, 'OFICIAL');
  });

  test('em 2026 as alíquotas vêm das tabelas oficiais e são registradas como oficiais', () => {
    const { resultado, aliquotasAplicadas } = calcularPedagioDaEntrada(pedagio(), { dados });
    assert.equal(resultado.trechos[0].cbs.aliquota.paraTextoPlano(), '0.900000');
    assert.equal(aliquotasAplicadas[0].cbs.situacao, 'OFICIAL');
  });

  test('estrutura: obrigatórios, tamanhos e limites, na ordem de declaração', () => {
    const r = resposta(() =>
      calcularPedagioDaEntrada(pedagio({ cst: '00', baseCalculo: '0.001', trechos: [{ numero: 0, uf: 'A', municipio: 1200013 }] }), { dados }),
    );
    assert.equal(
      r.detail,
      'Um ou mais campos são inválidos - [cst: tamanho deve ser entre 3 e 3] ' +
        '[baseCalculo: valor numérico fora do limite (<13 dígitos>.<2 dígitos> esperado)] ' +
        '[trechos[0].numero: deve ser maior que ou igual à 1] [trechos[0].uf: tamanho deve ser entre 2 e 2] ' +
        '[trechos[0].extensao: não deve ser nulo] ',
    );
  });
});
