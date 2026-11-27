import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal, lerJsonDecimal } from '../../src/numerico/index.js';
import { paraRespostaDeErro } from '../../src/erros/index.js';
import { paraJsonComDecimais } from '../../src/contrato/index.js';
import {
  calcularBaseCbsIbsMercadoriasDaEntrada,
  calcularBaseIsMercadorias,
  calcularBaseNfseDaEntrada,
  calcularBaseUnificadaNfseDaEntrada,
  lerJsonDaBase,
} from '../../src/bases/index.js';
import { lerArquivoOficial, lerLiterais, oficialDisponivel } from '../operacao/auxiliares/ambiente.js';
import { extrairCasos } from './auxiliares/testes-java.js';

/*
 * Os testes de controlador das bases de cálculo do projeto oficial são lidos do próprio
 * repositório: cada método vira um caso, com a entrada que envia e as expectativas que declara.
 * Ao final, cada literal da tabela D do corpus precisa ter sido conferido por algum caso.
 */

const PASTA = 'src/test/java/br/gov/serpro/rtc/testesintegracao/';
const ARQUIVOS = [
  'basecalculo/Teste_BaseCalculoCibs_Controller.java',
  'basecalculo/Teste_BaseCalculoIS_Controller.java',
  'nfse/Teste_nfse_3_calcularBaseCalculo.java',
  'basecalculo/Teste_BaseCalculoUnificadaNfse_Controller.java',
];

const ROTAS = {
  '/calculadora/base-calculo/cbs-ibs-mercadorias': calcularBaseCbsIbsMercadoriasDaEntrada,
  '/calculadora/base-calculo/is-mercadorias': calcularBaseIsMercadorias,
  '/calculadora/nfse/base-calculo': calcularBaseNfseDaEntrada,
  '/calculadora/base-calculo/base-calculo-unificada-nfse': calcularBaseUnificadaNfseDaEntrada,
};

const STATUS_ESPERADO = { isOk: (s) => s === 200, isBadRequest: (s) => s === 400, is4xxClientError: (s) => s >= 400 && s < 500 };

/** Executa como o controlador: a resposta é o JSON do resultado ou o corpo de erro. */
function executar({ rota, entrada }) {
  const calcular = ROTAS[rota];
  assert.ok(calcular, `rota sem correspondente no motor: ${rota}`);
  try {
    const bruto = entrada.texto === undefined ? entrada.objeto : lerJsonDaBase(entrada.texto);
    return { status: 200, corpo: lerJsonDecimal(paraJsonComDecimais(calcular(bruto))) };
  } catch (erro) {
    const resposta = paraRespostaDeErro(erro, { baseUrl: '', instante: '2026-01-01T00:00:00Z' });
    return { status: resposta.status, corpo: resposta, erro };
  }
}

const ler = (corpo, caminho) =>
  caminho
    .replace(/^\$\.?/, '')
    .replace(/\[(\d+)]/g, '.$1')
    .split('.')
    .filter((parte) => parte !== '')
    .reduce((atual, chave) => (atual === null || atual === undefined ? undefined : atual[chave]), corpo);

/** Igualdade de `jsonPath(...).value(...)`: número pelo valor, texto pelo texto. */
function valorConfere(obtido, esperado) {
  if (obtido instanceof Decimal) return /^-?[\d.]+$/.test(esperado) && obtido.comparar(Decimal.de(esperado)) === 0;
  return obtido === esperado;
}

function conferir(expectativa, resposta) {
  if (expectativa.tipo === 'status') return STATUS_ESPERADO[expectativa.valor](resposta.status);
  const valor = ler(resposta.corpo, expectativa.caminho);
  switch (expectativa.verificacao) {
    case 'value':
      return valorConfere(valor, expectativa.argumento);
    case 'doesNotExist':
      return valor === null || valor === undefined;
    case 'exists':
      return valor !== undefined;
    case 'isArray':
      return Array.isArray(valor);
    case 'isEmpty':
      return Array.isArray(valor) ? valor.length === 0 : valor === null || valor === undefined || valor === '';
    case 'isNotEmpty':
      return valor !== null && valor !== undefined && !(Array.isArray(valor) && valor.length === 0);
    default:
      throw new Error(`verificação sem tradução: ${expectativa.verificacao}`);
  }
}

const disponivel = oficialDisponivel();
const casosPorArquivo = disponivel
  ? await Promise.all(ARQUIVOS.map(async (arquivo) => ({ arquivo, casos: extrairCasos(await lerArquivoOficial(PASTA + arquivo)) })))
  : [];
const conferidos = new Map();

describe('testes oficiais de base de cálculo executados no motor', { skip: disponivel ? false : 'projeto oficial indisponível' }, () => {
  for (const { arquivo, casos } of casosPorArquivo) {
    describe(arquivo, () => {
      for (const caso of casos) {
        test(caso.metodo, () => {
          const resposta = executar(caso);
          const falhas = caso.expectativas
            .filter((expectativa) => !conferir(expectativa, resposta))
            .map((expectativa) => JSON.stringify(expectativa));
          assert.deepEqual(falhas, [], `${caso.metodo}: ${resposta.erro?.message ?? paraJsonComDecimais(resposta.corpo)}`);
          conferidos.set(caso.metodo, caso);
        });
      }
    });
  }

  test('cada literal da tabela D corresponde a uma expectativa conferida', async () => {
    const literais = (await lerLiterais()).filter((literal) => literal.tabela === 'D');
    assert.equal(literais.length, 66);
    const semCobertura = literais.filter((literal) => {
      const caso = conferidos.get(literal.origem.metodo);
      if (caso === undefined) return true;
      if (literal.campo === 'status') return !caso.expectativas.some((e) => e.tipo === 'status');
      return !caso.expectativas.some(
        (e) => e.tipo === 'jsonPath' && e.caminho === `$.${literal.campo}` && e.verificacao === 'value' && valorConfere(
          e.argumento.match(/^-?[\d.]+$/) ? Decimal.de(e.argumento) : e.argumento,
          literal.valor_esperado,
        ),
      );
    });
    assert.deepEqual(semCobertura.map((literal) => literal.id), []);
  });
});
