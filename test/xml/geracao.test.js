import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal, lerJsonDecimal } from '../../src/numerico/index.js';
import { ErroLeituraEntrada, ErroParametroInvalido, paraRespostaDeErro } from '../../src/erros/index.js';
import { resultadoParaJson } from '../../src/contrato/index.js';
import { calcularTributos } from '../../src/operacao/index.js';
import { gerarXml, gerarXmlDoResultado, listarDocumentosDeGeracao, listarDocumentosDeValidacao } from '../../src/xml/index.js';
import { carregarRepositorio, lerArquivoOficial, oficialDisponivel } from '../operacao/auxiliares/ambiente.js';
import { capturarErro, operacaoComItem } from '../operacao/auxiliares/cenarios.js';

const PASTA = 'src/test/resources/entradas/xml/';
const DOCUMENTOS = ['nfe', 'nfce', 'cte', 'cte-simplificado', 'bpe', 'bpe-tm', 'nf3e'];
const resposta = (funcao) => paraRespostaDeErro(capturarErro(funcao), { baseUrl: '', instante: 'x' });

/** ROC mínimo com um objeto de CBS e IBS e o total. */
function rocMinimo(campos = {}) {
  const IBSCBS = {
    CST: '000',
    cClassTrib: '000001',
    gIBSCBS: {
      vBC: '100.00',
      gIBSUF: { pIBSUF: '0.10', vIBSUF: '0.10' },
      gIBSMun: { pIBSMun: '0.00', vIBSMun: '0.00' },
      vIBS: '0.10',
      gCBS: { pCBS: '0.90', vCBS: '0.90' },
    },
  };
  return {
    objetos: [{ nObj: 1, tribCalc: { IBSCBS } }],
    total: { tribCalc: { IBSCBSTot: { vBCIBSCBS: '100.00' } } },
    ...campos,
  };
}

describe('XML contra os exemplos do repositório oficial', { skip: oficialDisponivel() ? false : 'projeto oficial indisponível' }, () => {
  for (const documento of DOCUMENTOS) {
    test(`${documento}: texto idêntico ao exemplo gerado a partir de entrada.json`, async () => {
      const roc = lerJsonDecimal(await lerArquivoOficial(`${PASTA}entrada.json`));
      const esperado = (await lerArquivoOficial(`${PASTA}${documento}.xml`)).replace(/\r\n/g, '\n');
      assert.equal(gerarXml(roc, documento), esperado);
    });
  }
});

describe('geração de XML', () => {
  test('o resultado do motor gera o XML do seu JSON, com os valores formatados', async () => {
    const dados = await carregarRepositorio();
    const resultado = calcularTributos(operacaoComItem(), { dados });
    const xml = gerarXmlDoResultado(resultado, 'nfe');
    assert.equal(gerarXml(lerJsonDecimal(resultadoParaJson(resultado)), 'nfe'), xml);
    assert.match(xml, /<vBC>200.00<\/vBC>/);
    assert.ok(!xml.includes('memoriaCalculo'));
    assert.match(xml, /<det nItem="1">/);
  });

  test('número sai com a forma do BigDecimal, sem reformatação', () => {
    const roc = rocMinimo();
    roc.objetos[0].tribCalc.IBSCBS.gIBSCBS.vBC = '0.00000000';
    roc.objetos[0].tribCalc.IBSCBS.gIBSCBS.vIBS = '1E+3';
    const xml = gerarXml(roc, 'cte');
    assert.match(xml, /<vBC>0E-8<\/vBC>/);
    assert.match(xml, /<vIBS>1E\+3<\/vIBS>/);
  });

  test('compra governamental: códigos como texto e redutor com 2 a 4 casas; NFC-e não a emite', () => {
    const roc = rocMinimo({ oper: { gCompraGov: { tpEnteGov: 1, pRedutor: new Decimal(1234560n, 5), tpOperGov: 2 } } });
    assert.match(gerarXml(roc, 'bpe'), /<gCompraGov>\n {6}<tpEnteGov>1<\/tpEnteGov>\n {6}<pRedutor>12.3456<\/pRedutor>\n {6}<tpOperGov>2<\/tpOperGov>/);
    assert.ok(!gerarXml(roc, 'nfce').includes('gCompraGov'));
  });

  test('campos do ROC sem lugar no leiaute são descartados', () => {
    const roc = rocMinimo();
    roc.objetos[0].tribCalc.IBSCBS.gIBSCBS.gCBS.gDevTrib = { pDevTrib: '1.00', vDevTrib: '0.50' };
    roc.total.tribCalc.IBSCBSTot.gIBS = { vIBS: '0.10', vCredPres: '1.00' };
    const xml = gerarXml(roc, 'nf3e');
    assert.match(xml, /<gDevTrib>\n\s*<vDevTrib>0.50<\/vDevTrib>\n\s*<\/gDevTrib>/);
    assert.ok(!xml.includes('pDevTrib'));
    assert.ok(!xml.includes('vCredPres'));
  });

  test('quantidade de objetos e total incompatíveis são campo inválido (400)', () => {
    const doisObjetos = rocMinimo();
    doisObjetos.objetos.push({ ...doisObjetos.objetos[0], nObj: 2 });
    const casos = [
      [() => gerarXml(doisObjetos, 'cte'), 'ROC deve conter um item'],
      [() => gerarXml(rocMinimo({ objetos: [] }), 'nfe'), 'ROC deve conter ao menos um objeto'],
      [() => gerarXml(rocMinimo({ objetos: [] }), 'nf3e'), 'ROC deve conter ao menos um item'],
      [() => gerarXml(rocMinimo({ total: null }), 'nfce'), 'Total do ROC não informado'],
      [() => gerarXml(rocMinimo({ total: null }), 'bpe-tm'), 'Total do ROC não informado'],
    ];
    for (const [funcao, mensagem] of casos) {
      const r = resposta(funcao);
      assert.equal(r.status, 400);
      assert.equal(r.detail, mensagem);
    }
    assert.doesNotThrow(() => gerarXml(rocMinimo({ total: null }), 'bpe'));
    const nf3e = gerarXml(doisObjetos, 'nf3e');
    assert.equal((nf3e.match(/<NFdet>/g) ?? []).length, 1);
    assert.equal((nf3e.match(/<det nItem=/g) ?? []).length, 2);
  });

  test('tipo de documento: sem diferença de caixa, NFS-e recusada (400) e mnemônico desconhecido', () => {
    assert.doesNotThrow(() => gerarXml(rocMinimo(), 'CTE-Simplificado'));
    const nfse = resposta(() => gerarXml(rocMinimo(), 'nfse'));
    assert.equal(nfse.status, 400);
    assert.equal(nfse.detail, 'Tipo de documento não suportado: NFSE');
    assert.ok(capturarErro(() => gerarXml(rocMinimo(), 'nfe-x')) instanceof ErroParametroInvalido);
  });

  test('ROC com valor ilegível é corpo ilegível; caracteres especiais são escapados', () => {
    const roc = rocMinimo();
    roc.objetos[0].tribCalc.IBSCBS.gIBSCBS.vBC = 'abc';
    assert.ok(capturarErro(() => gerarXml(roc, 'cte')) instanceof ErroLeituraEntrada);
    const comUnidade = rocMinimo();
    comUnidade.objetos[0].tribCalc.IS = { CSTIS: '000', cClassTribIS: '000001', uTrib: 'A<&>' };
    assert.match(gerarXml(comUnidade, 'nfe'), /<uTrib>A&lt;&amp;&gt;<\/uTrib>/);
  });

  test('objeto do ROC nulo ou sem tribCalc é campo inválido (400)', () => {
    for (const roc of [{ objetos: [{ nObj: 1 }], total: { tribCalc: {} } }, { objetos: [null], total: { tribCalc: {} } }]) {
      const erro = paraRespostaDeErro(capturarErro(() => gerarXml(roc, 'nfe')), { baseUrl: 'http://localhost:8080', instante: '2026-01-01T00:00:00Z' });
      assert.equal(erro.status, 400);
      assert.equal(erro.detail, 'Objeto do ROC sem o grupo tribCalc');
    }
  });

  test('listagens de documentos de geração e de validação', () => {
    assert.deepEqual(listarDocumentosDeGeracao().map(({ mnemonico }) => mnemonico), DOCUMENTOS);
    assert.deepEqual(listarDocumentosDeValidacao()[2], { nome: 'NFSe', mnemonico: 'nfse', versaoNotaTecnica: 'v1.01.03 - NT004' });
  });
});
