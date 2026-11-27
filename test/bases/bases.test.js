import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ErroEstruturaEntrada, ErroLeituraEntrada, paraRespostaDeErro } from '../../src/erros/index.js';
import { paraJsonComDecimais } from '../../src/contrato/index.js';
import {
  calcularBaseCbsIbsMercadoriasDaEntrada,
  calcularBaseIsMercadorias,
  calcularBaseNfseDaEntrada,
  calcularBaseUnificada,
  calcularBaseUnificadaNfseDaEntrada,
  lerJsonDaBase,
  lerNatureza,
} from '../../src/bases/index.js';
import { lerArquivoOficial, oficialDisponivel } from '../operacao/auxiliares/ambiente.js';
import { capturarErro } from '../operacao/auxiliares/cenarios.js';

const OPCOES_RESPOSTA = { baseUrl: 'http://localhost:8080', instante: '2026-01-01T00:00:00Z' };
const resposta = (funcao) => paraRespostaDeErro(capturarErro(funcao), OPCOES_RESPOSTA);
const json = (resultado) => paraJsonComDecimais(resultado);

describe('base unificada de NF-e e NFC-e', () => {
  test('bases com escala 8, inclusive zero, e componentes no nível de cima do JSON', () => {
    const resultado = calcularBaseUnificada({ anoFatoGerador: 2026, tipoDocumento: 55, natureza: 'BEM', vProd: '100.00', vDesc: '10' });
    assert.equal(json(resultado), '{"baseRG":90.00000000,"baseIS":90.00000000,"baseSN":90.00000000,"avisos":[]}');
    const zerada = calcularBaseUnificada({ anoFatoGerador: 2026, tipoDocumento: 65, natureza: 'bem' });
    assert.equal(json(zerada), '{"baseRG":0E-8,"baseIS":0E-8,"baseSN":0E-8,"avisos":[]}');
  });

  test('base negativa não é erro', () => {
    const resultado = calcularBaseUnificada({ anoFatoGerador: 2026, tipoDocumento: 55, natureza: 'BEM', vProd: '10', vDesc: '20' });
    assert.equal(resultado.baseRG.paraTexto(), '-10.00000000');
  });

  test('avisos: primeira condição que falha, na ordem vigência, natureza e modelo', () => {
    const { avisos } = calcularBaseUnificada({
      anoFatoGerador: 2026,
      tipoDocumento: 65,
      natureza: 'servico',
      vII: '1',
      vIS: '2',
      vICMSUFDest: '3',
      vISSQN: '0',
    });
    assert.deepEqual(avisos, [
      'Campo vII não compõe as bases para a natureza SERVICO (aplicável apenas a BEM) e foi ignorado no cálculo',
      'Campo vIS não compõe as bases para o ano 2026 (vigência 2027–2033) e foi ignorado no cálculo',
      'Campo vICMSUFDest não compõe as bases para a natureza SERVICO (aplicável apenas a BEM) e foi ignorado no cálculo',
    ]);
  });

  test('modelo diferente de 55 e 65 é campo inválido', () => {
    const r = resposta(() => calcularBaseUnificada({ anoFatoGerador: 2026, tipoDocumento: 57, natureza: 'BEM' }));
    assert.equal(r.status, 400);
    assert.equal(r.detail, 'Tipo de documento deve ser 55 (NF-e) ou 65 (NFC-e)');
  });

  test('natureza: caixa, acentos e espaço como no leitor do original', () => {
    assert.equal(lerNatureza('serviço'), 'SERVICO');
    assert.equal(lerNatureza('Bem'), 'BEM');
    assert.equal(lerNatureza('bem '), null);
    assert.equal(lerNatureza('   '), null);
    const r = resposta(() => calcularBaseUnificada({ anoFatoGerador: 2026, tipoDocumento: 55, natureza: 'produto' }));
    assert.equal(r.detail, 'Um ou mais campos são inválidos - [natureza: não deve ser nulo] ');
  });

  test('componente negativo é barrado pela validação com o caminho do grupo', () => {
    const r = resposta(() => calcularBaseUnificada({ anoFatoGerador: 2026, tipoDocumento: 55, natureza: 'BEM', vProd: '-1' }));
    assert.equal(r.detail, 'Um ou mais campos são inválidos - [componentes.vProd: deve ser maior que ou igual à 0] ');
  });
});

describe('exemplo de base unificada da documentação oficial', { skip: oficialDisponivel() ? false : 'projeto oficial indisponível' }, () => {
  test('a resposta coincide com a documentada, inclusive a escala e os avisos', async () => {
    const documento = await lerArquivoOficial('docs/exemplos.md');
    const blocos = [...documento.matchAll(/```json\r?\n([\s\S]*?)```/g)].map(([, bloco]) => bloco);
    const indice = blocos.findIndex((bloco) => bloco.includes('"tipoDocumento": 55'));
    assert.ok(indice >= 0);
    const obtido = json(calcularBaseUnificada(lerJsonDaBase(blocos[indice])));
    assert.equal(obtido, json(lerJsonDaBase(blocos[indice + 1])));
  });
});

describe('bases de mercadorias e de NFS-e', () => {
  test('a escala do resultado é a maior escala dos valores', () => {
    const resultado = calcularBaseCbsIbsMercadoriasDaEntrada({ anoFatoGerador: 2027, valorBem: '100.005', icms: '0.5' });
    assert.equal(json(resultado), '{"baseCalculo":99.505}');
    assert.equal(json(calcularBaseIsMercadorias({ anoFatoGerador: 2027 })), '{"baseCalculo":0}');
  });

  test('ano anterior ao início do tributo', () => {
    assert.equal(resposta(() => calcularBaseIsMercadorias({ anoFatoGerador: 2026 })).detail, 'Para IS, o ano do fato gerador deve ser 2027 ou superior');
    assert.equal(
      resposta(() => calcularBaseCbsIbsMercadoriasDaEntrada({ anoFatoGerador: 2025 })).detail,
      'Para CBS/IBS, o ano do fato gerador deve ser 2026 ou superior',
    );
    assert.equal(resposta(() => calcularBaseNfseDaEntrada({ anoFatoGerador: 2025, valorServico: '1' })).detail, 'O ano do fato gerador deve ser 2026 ou superior');
  });

  test('campos extintos: rótulos em ordem alfabética e PIS/COFINS antes de ICMS/ISS', () => {
    const r = resposta(() =>
      calcularBaseCbsIbsMercadoriasDaEntrada({ anoFatoGerador: 2033, valorBem: '100', pisImportacao: '1', cofins: '1', icms: '1' }),
    );
    assert.equal(r.status, 400);
    assert.equal(r.detail, 'Os seguintes campos não podem ser informados a partir de 2027: COFINS, PIS Importação');
    const icms = resposta(() => calcularBaseIsMercadorias({ anoFatoGerador: 2033, valorBem: '100', iss: '1', icms: '1' }));
    assert.equal(icms.detail, 'Os seguintes campos não podem ser informados a partir de 2033: ICMS, ISS');
  });

  test('base negativa é campo inválido, com a mensagem de cada cálculo', () => {
    assert.equal(
      resposta(() => calcularBaseIsMercadorias({ anoFatoGerador: 2027, valorBem: '1', ipi: '2' })).detail,
      'Base de cálculo não pode ser negativa. A soma dos valores que não integram a base é maior que a soma dos valores que integram a base.',
    );
    assert.equal(
      resposta(() => calcularBaseNfseDaEntrada({ anoFatoGerador: 2026, valorServico: '1', iss: '2' })).detail,
      'Base de cálculo não pode ser negativa. Valores que não integram a base são maiores que o valor do serviço.',
    );
  });

  test('campo enviado como nulo substitui o padrão zero e interrompe o cálculo com erro interno', () => {
    const r = resposta(() => calcularBaseIsMercadorias({ anoFatoGerador: 2027, juros: null }));
    assert.equal(r.status, 500);
  });

  test('validação: ano positivo, valor do serviço obrigatório e positivo', () => {
    assert.equal(
      resposta(() => calcularBaseIsMercadorias({ anoFatoGerador: 0, valorBem: '-1' })).detail,
      'Um ou mais campos são inválidos - [anoFatoGerador: deve ser maior que 0] [valorBem: deve ser maior que ou igual à 0] ',
    );
    assert.equal(
      resposta(() => calcularBaseNfseDaEntrada({ anoFatoGerador: 2026, valorServico: '0' })).detail,
      'Um ou mais campos são inválidos - [valorServico: deve ser maior que 0] ',
    );
  });
});

describe('base unificada de NFS-e', () => {
  const entrada = (campos) => ({ anoFatoGerador: 2026, opSimpNac: 1, situacao: 'comum', ...campos });

  test('MEI: bases nulas escritas explicitamente, aviso E1302 e erro de documentos', () => {
    const resultado = calcularBaseUnificadaNfseDaEntrada(entrada({ opSimpNac: 2, documentos: [{ tpAjusteBC: '101', vAjusteAplic: '1' }] }));
    assert.equal(
      json(resultado),
      '{"baseRG":null,"baseSN":null,"avisos":["E1302: Operação MEI: bases de cálculo não aplicáveis"],' +
        '"erros":[{"codigo":"E0436","mensagem":"Documentos de ajuste não são permitidos para MEI"}]}',
    );
  });

  test('arredondamento a duas casas depois de cada subtração em escala 8', () => {
    const resultado = calcularBaseUnificadaNfseDaEntrada(entrada({ vServ: '100.005', vDescIncond: '0.000000005' }));
    assert.equal(resultado.baseRG.paraTexto(), '100.00');
  });

  test('base negativa que arredonda para zero não gera erro', () => {
    const resultado = calcularBaseUnificadaNfseDaEntrada(entrada({ vServ: '0', vDescIncond: '0.004' }));
    assert.equal(resultado.baseRG.paraTexto(), '0.00');
    assert.deepEqual(resultado.erros, []);
  });

  test('regime de apuração proibido para não optante e grupo de locação fora de contexto', () => {
    const resultado = calcularBaseUnificadaNfseDaEntrada(
      entrada({ regApIBSCBSSN: 1, locacao: { pCopropriedade: '1', vTotOper: '1', vDescIncondTot: '0', somaAjustesLocImoveis: '0' } }),
    );
    assert.deepEqual(resultado.erros, [{ codigo: 'EXXX-REGAP', mensagem: 'Campo regApIBSCBSSN proibido para não optante do Simples Nacional' }]);
    assert.deepEqual(resultado.avisos, ['Grupo locacao ignorado fora de contexto de locação de imóveis']);
    assert.equal(resultado.baseSN, null);
  });

  test('locação sem o grupo é campo inválido', () => {
    const r = resposta(() => calcularBaseUnificadaNfseDaEntrada(entrada({ situacao: 'locacao9903' })));
    assert.equal(r.status, 400);
    assert.equal(r.detail, 'Campo locacao obrigatório quando situacao é locacao9903');
  });

  test('códigos inválidos e situação desconhecida são corpo ilegível', () => {
    for (const campos of [{ opSimpNac: 5 }, { regApIBSCBSSN: '9' }, { situacao: 'COMUM' }]) {
      const erro = capturarErro(() => calcularBaseUnificadaNfseDaEntrada(entrada(campos)));
      assert.ok(erro instanceof ErroLeituraEntrada, JSON.stringify(campos));
      assert.equal(paraRespostaDeErro(erro, OPCOES_RESPOSTA).status, 400);
    }
    assert.equal(capturarErro(() => calcularBaseUnificadaNfseDaEntrada(entrada({ opSimpNac: 5 }))).message, 'Código inválido para OpcaoSimplesNacional: 5');
  });

  test('documento sem tipo ou sem valor viola a estrutura', () => {
    const erro = capturarErro(() => calcularBaseUnificadaNfseDaEntrada(entrada({ documentos: [{ tpAjusteBC: ' ', vAjusteAplic: null }] })));
    assert.ok(erro instanceof ErroEstruturaEntrada);
    assert.deepEqual(
      erro.violacoes.map(({ campo, mensagem }) => `${campo}: ${mensagem}`),
      ['documentos[0].tpAjusteBC: não deve estar em branco', 'documentos[0].vAjusteAplic: não deve ser nulo'],
    );
  });

  test('a validação pode ser desligada', () => {
    assert.throws(() => calcularBaseIsMercadorias({ anoFatoGerador: 2027, ipi: '-1' }), ErroEstruturaEntrada);
    const resultado = calcularBaseIsMercadorias({ anoFatoGerador: 2027, ipi: '-1' }, { validar: false });
    assert.equal(resultado.baseCalculo.paraTexto(), '1');
  });
});
