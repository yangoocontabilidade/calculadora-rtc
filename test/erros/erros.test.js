import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  CODIGOS_VALIDACAO,
  ENTRADAS,
  EXCECOES_ABSTRATAS,
  ErroDominio,
  buscarEntrada,
  buscarPorCodigo,
  codigoDeValidacao,
  criarErro,
  descreverErro,
  erroDeObservabilidade,
  erroDeValidacao,
  paraRespostaDeErro,
  parametrosExigidos,
  ponteiroDoItem,
  ponteiroGlobal,
  respostaDeCamposInvalidos,
  respostaDeErrosDoCalculo,
  respostaDeParametroInvalido,
} from '../../src/erros/index.js';

const BASE = 'https://calculadora.exemplo.gov.br';
const INSTANTE = new Date('2027-01-05T12:00:00.000Z');

describe('contagem do catálogo', () => {
  test('tem 56 exceções concretas e 4 abstratas', () => {
    assert.equal(ENTRADAS.length, 56);
    assert.equal(EXCECOES_ABSTRATAS.length, 4);
  });

  test('não repete nome de exceção e não mistura abstratas com concretas', () => {
    const nomes = ENTRADAS.map((e) => e.excecao);
    assert.equal(new Set(nomes).size, nomes.length);
    for (const abstrata of EXCECOES_ABSTRATAS) assert.equal(buscarEntrada(abstrata.nome), undefined);
  });

  test('tem 49 códigos, todos únicos, e 7 exceções sem código', () => {
    const codigos = ENTRADAS.map((e) => e.codigo).filter((c) => c !== null);
    assert.equal(codigos.length, 49);
    assert.equal(new Set(codigos).size, 49);
    assert.equal(ENTRADAS.length - codigos.length, 7);
  });

  test('REG tem 36 códigos sem o 017, CAL tem 12 mais o 999', () => {
    const codigos = ENTRADAS.map((e) => e.codigo).filter(Boolean);
    const reg = codigos.filter((c) => c.startsWith('REG-'));
    assert.equal(reg.length, 36);
    assert.ok(!reg.includes('REG-017'));
    assert.deepEqual(
      codigos.filter((c) => c.startsWith('CAL-')).sort().slice(-1),
      ['CAL-999'],
    );
    assert.equal(codigos.filter((c) => c.startsWith('CAL-')).length, 13);
  });

  test('as seis exceções que nunca são lançadas estão marcadas', () => {
    const inalcancaveis = ENTRADAS.filter((e) => !e.alcancavel).map((e) => e.excecao).sort();
    assert.deepEqual(inalcancaveis, [
      'AliquotaAdRemNaoEncontradaException',
      'CaptchaException',
      'ErroInternoSistemaException',
      'ImpostoSeletivoInformadoIndevidamenteException',
      'NomenclaturaException',
      'TributacaoRegularInformadaIndevidamenteException',
    ]);
  });

  test('o catálogo é imutável', () => {
    assert.ok(Object.isFrozen(ENTRADAS));
    assert.ok(Object.isFrozen(ENTRADAS[0]));
    assert.ok(Object.isFrozen(ENTRADAS[0].variantes));
  });
});

describe('entradas', () => {
  test('toda entrada tem mensagem, título, caminho, estado e situação HTTP', () => {
    for (const e of ENTRADAS) {
      assert.ok(e.mensagem.length > 0, e.excecao);
      assert.ok(e.titulo.length > 0, e.excecao);
      assert.match(e.caminho, /^[a-z0-9]+(-[a-z0-9]+)*$/, e.excecao);
      assert.ok([400, 404, 422, 500].includes(e.status), e.excecao);
      assert.ok(['INCONSISTENCIA_ENTRADA', 'FALHA_TECNICA', 'NAO_IMPLEMENTADO'].includes(e.estado), e.excecao);
    }
  });

  test('o estado e a descrição acompanham a existência de código', () => {
    for (const e of ENTRADAS) {
      assert.equal(e.descricao !== null, e.codigo !== null, e.excecao);
      if (e.codigo?.startsWith('REG-')) assert.equal(e.estado, 'INCONSISTENCIA_ENTRADA', e.excecao);
      if (e.codigo === null) assert.equal(e.estado, 'FALHA_TECNICA', e.excecao);
    }
    assert.equal(buscarEntrada('ErroFaltaImplementacaoException').estado, 'NAO_IMPLEMENTADO');
  });

  test('a situação HTTP segue a superclasse, com as duas exceções de tratador próprio', () => {
    const porSuperclasse = {
      ValidacaoException: 422,
      EntidadeNaoEncontradaException: 404,
      CampoInvalidoException: 400,
      ErroInternoSistemaException: 500,
    };
    for (const e of ENTRADAS) {
      if (e.superclasse in porSuperclasse) {
        const esperado = e.excecao === 'CaptchaException' ? 400 : porSuperclasse[e.superclasse];
        assert.equal(e.status, esperado, e.excecao);
      }
    }
    assert.equal(buscarEntrada('CaptchaException').status, 400);
    assert.equal(buscarEntrada('PlataformaDownloadNaoEncontradaException').status, 404);
    assert.equal(buscarEntrada('DataFatoGeradorNaoInformadaException').status, 400);
    assert.equal(buscarEntrada('FormaAplicacaoNaoTratadaException').status, 500);
  });

  test('REG-026 e REG-034 compartilham título e caminho do tipo de problema', () => {
    const a = buscarEntrada('BaseCalculoInconsistenteException');
    const b = buscarEntrada('BaseCalculoComponentesInconsistenteException');
    assert.notEqual(a.codigo, b.codigo);
    assert.equal(a.caminho, b.caminho);
    assert.equal(a.titulo, b.titulo);
  });

  test('os campos padrão do ponteiro seguem o original', () => {
    assert.equal(buscarEntrada('NcmNaoEncontradaException').campo, 'ncm');
    assert.equal(buscarEntrada('IncompatibilidadeSuspensaoException').campo, 'tributacaoRegular/cClassTrib');
    assert.equal(buscarEntrada('AliquotaImpostoSeletivoNaoInformadaException').campo, 'aliquotasNominais/impostoSeletivo');
    assert.equal(buscarEntrada('ErroFaltaImplementacaoException').campo, 'cClassTrib');
    assert.equal(buscarEntrada('MunicipioNaoEncontradoException').campo, null);
  });
});

describe('busca exata por classe, sem herança', () => {
  test('uma subclasse sem entrada própria não herda a entrada da superclasse', () => {
    assert.equal(buscarEntrada('CampoInvalidoException').codigo, 'REG-024');
    assert.equal(buscarEntrada('DataFatoGeradorNaoInformadaException').codigo, 'REG-021');
    assert.equal(buscarEntrada('FormaAplicacaoNaoTratadaException').codigo, null);
    assert.equal(buscarEntrada('ErroInternoSistemaException').codigo, 'CAL-999');
  });

  test('nome desconhecido ou de classe abstrata não tem entrada', () => {
    assert.equal(buscarEntrada('ValidacaoException'), undefined);
    assert.equal(buscarEntrada('NegocioException'), undefined);
    assert.equal(buscarEntrada('QualquerCoisa'), undefined);
  });

  test('descreverErro devolve tipo de erro de sistema para o que não é erro de domínio do catálogo', () => {
    for (const erro of [new Error('falha'), new ErroDominio({ excecao: 'Inexistente', mensagem: 'x' })]) {
      const d = descreverErro(erro);
      assert.equal(d.codigo, null);
      assert.equal(d.tipoProblema, 'ERRO_SISTEMA');
      assert.equal(d.titulo, 'Erro de sistema não previsto');
      assert.equal(d.status, 500);
    }
  });

  test('descreverErro de uma exceção sem tipo próprio cai no tipo de erro de sistema', () => {
    const d = descreverErro(criarErro('FormaAplicacaoNaoTratadaException'));
    assert.equal(d.tipoProblema, 'ERRO_SISTEMA');
    assert.equal(d.caminho, 'erro-de-sistema-nao-previsto');
  });
});

describe('fábrica de erros', () => {
  test('monta a mensagem fixa', () => {
    const erro = criarErro('NcmNbsSimultaneasException');
    assert.ok(erro instanceof ErroDominio);
    assert.equal(erro.excecao, 'NcmNbsSimultaneasException');
    assert.equal(erro.message, 'Não é permitido informar NCM e NBS simultaneamente para um item');
  });

  test('monta mensagens com parâmetros nomeados', () => {
    assert.equal(
      criarErro('NcmNaoEncontradaException', { ncm: '12345678', data: '2027-01-01' }).message,
      'NCM de código 12345678 não encontrada para a data 2027-01-01',
    );
    assert.equal(
      criarErro('MunicipioNaoPertencenteException', { codigoMunicipio: 3550308, siglaUf: 'RJ' }).message,
      'Município de código 3550308 não pertence à UF de sigla RJ',
    );
    assert.equal(
      criarErro('ClassificacaoTributariaNaoVinculadaSituacaoTributariaException', { cClassTrib: '000001', cst: '200', tributo: 'Imposto Seletivo' }).message,
      'Classificação tributária (cClassTrib) de código 000001 não está vinculada à situação tributária (CST) de código 200 (Imposto Seletivo)',
    );
    assert.equal(
      criarErro('BaseCalculoInconsistenteException', { baseCalculo: '100.00', baseCalculoImpostoSeletivo: '60.00', impostoSeletivoInformado: '30.00' }).message,
      'A base de cálculo de CBS e IBS informada 100.00 difere da soma da base de cálculo do Imposto Seletivo 60.00 com o Imposto Seletivo informado 30.00',
    );
  });

  test('a ordem dos argumentos é a da mensagem, e não a do construtor do original', () => {
    const erro = criarErro('SituacaoTributariaNaoEncontradaException', { codigo: '200', tributo: 'CBS e IBS', data: '2027-01-01' });
    assert.equal(erro.message, 'Situação tributária (CST) não encontrada para código 200 e data 2027-01-01 (CBS e IBS)');
  });

  test('valor nulo aparece como null e datas viram AAAA-MM-DD', () => {
    const erro = criarErro('AliquotaNaoEncontradaException', {
      idTributo: 1, codigoUf: null, codigoMunicipio: 3550308, data: new Date('2027-03-04T00:00:00Z'),
    });
    assert.equal(
      erro.message,
      'Alíquota de referencia ou padrão não encontrada para o tributo com id 1, UF null, município 3550308 e data 2027-03-04',
    );
  });

  test('listas usam a notação do original', () => {
    const erro = criarErro('PlataformaDownloadNaoEncontradaException', { plataforma: 'x', plataformasDisponiveis: ['a', 'b'] });
    assert.equal(erro.message, "Plataforma de download 'x' não encontrada. Plataformas disponíveis: [a, b]");
  });

  test('variantes reproduzem os construtores alternativos', () => {
    assert.equal(criarErro('AliquotaNegativaException').message, 'Alíquota não pode ter valor negativo');
    assert.equal(criarErro('AliquotaNegativaException', {}, { variante: 'referencia' }).message, 'Alíquota de referência não pode ter valor negativo');
    assert.equal(criarErro('AliquotaNegativaException', {}, { variante: 'padrao' }).message, 'Alíquota padrão não pode ter valor negativo');
    assert.equal(criarErro('AliquotaNegativaException', {}, { variante: 'aplicavel' }).message, 'Alíquota aplicável resultante não pode ter valor negativo');
    assert.equal(criarErro('AliquotaReferenciaNaoEncontradaException').message, 'Alíquota de referência não encontrada');
    assert.equal(
      criarErro('AliquotaReferenciaNaoEncontradaException', { idTributo: 2, data: '2027-01-01' }, { variante: 'porTributoEData' }).message,
      'Alíquota de referência não encontrada para o tributo com id 2 e data 2027-01-01',
    );
    assert.equal(
      criarErro('ClassificacaoTributariaNaoEncontradaException', { id: 7 }, { variante: 'porId' }).message,
      'Classificação tributária não encontrada para id 7',
    );
    assert.equal(
      criarErro('ErroFaltaImplementacaoException', { classificacao: '550001' }).message,
      'A classificação tributária 550001 ainda não possui tratamento tributário implementado na Calculadora. Essa funcionalidade está prevista no roadmap e será disponibilizada em versão futura.',
    );
    assert.equal(
      criarErro('ErroFaltaImplementacaoException', { tpDoc: 9, sigla: 'DERE' }, { variante: 'tipoDfe' }).message,
      'Tipo de documento fiscal (tpDoc) de código 9 (DERE) não possui tratamento implementado na Calculadora',
    );
  });

  test('registra parâmetros e variante no erro', () => {
    const erro = criarErro('UfNaoEncontradaException', { siglaUf: 'XX' });
    assert.deepEqual(erro.parametros, { siglaUf: 'XX' });
    assert.equal(erro.variante, undefined);
  });

  test('exige todos os parâmetros, a exceção no catálogo e variante existente', () => {
    assert.throws(() => criarErro('UfNaoEncontradaException', {}), TypeError);
    assert.throws(() => criarErro('Inexistente'), RangeError);
    assert.throws(() => criarErro('AliquotaNegativaException', {}, { variante: 'outra' }), RangeError);
  });

  test('parametrosExigidos lista os nomes na ordem da mensagem', () => {
    assert.deepEqual(parametrosExigidos('TipoDfeNaoEncontradoException'), ['tpDoc', 'data']);
    assert.deepEqual(parametrosExigidos('NcmNbsSimultaneasException'), []);
    assert.deepEqual(parametrosExigidos('ErroFaltaImplementacaoException', 'tipoDfe'), ['tpDoc', 'sigla']);
  });

  test('toda mensagem do catálogo pode ser montada com seus próprios parâmetros', () => {
    for (const e of ENTRADAS) {
      const modelos = [[undefined, e.mensagem], ...Object.entries(e.variantes)];
      for (const [variante] of modelos) {
        const parametros = Object.fromEntries(parametrosExigidos(e.excecao, variante).map((nome) => [nome, `<${nome}>`]));
        const erro = criarErro(e.excecao, parametros, { variante });
        assert.ok(!/[{}]/.test(erro.message), e.excecao);
      }
    }
  });

  test('CAL-012 é entidade não encontrada, com a mensagem montada', () => {
    const erro = criarErro('TributoSituacaoTributariaNaoEncontradoException', { idSituacaoTributaria: 2, data: '2027-01-01' });
    assert.equal(erro.excecao, 'TributoSituacaoTributariaNaoEncontradoException');
    assert.equal(erro.message, 'Tributo não encontrado para situação tributária com id 2 e data 2027-01-01');
    const resposta = paraRespostaDeErro(erro, { baseUrl: BASE, instante: INSTANTE });
    assert.equal(resposta.status, 404);
    assert.equal(resposta.title, 'Tributo/situação tributária não encontrado');
    const { erro: detalhe } = erroDeObservabilidade(erro, { indice: 0, baseUrl: BASE });
    assert.equal(detalhe.code, 'CAL-012');
  });
});

describe('resposta de erro do modo normal', () => {
  test('monta tipo, título, situação, detalhe e instante', () => {
    const erro = criarErro('NcmNaoEncontradaException', { ncm: '1', data: '2027-01-01' });
    assert.deepEqual(paraRespostaDeErro(erro, { baseUrl: BASE, instante: INSTANTE }), {
      type: `${BASE}/errors/ncm-nao-encontrada`,
      title: 'NCM não encontrada',
      status: 404,
      detail: 'NCM de código 1 não encontrada para a data 2027-01-01',
      timestamp: '2027-01-05T12:00:00.000Z',
    });
  });

  test('mapeia a situação por família de exceção', () => {
    const status = (nome, parametros) => paraRespostaDeErro(criarErro(nome, parametros), { baseUrl: BASE, instante: INSTANTE }).status;
    assert.equal(status('NcmNbsSimultaneasException'), 422);
    assert.equal(status('DataFatoGeradorNaoInformadaException'), 400);
    assert.equal(status('FormaAplicacaoNaoDefinidaException'), 500);
  });

  test('erro que não é de domínio vira erro de sistema com situação 500', () => {
    const r = paraRespostaDeErro(new RangeError('estouro'), { baseUrl: BASE, instante: INSTANTE });
    assert.equal(r.status, 500);
    assert.equal(r.title, 'Erro de sistema não previsto');
    assert.equal(r.type, `${BASE}/errors/erro-de-sistema-nao-previsto`);
    assert.equal(r.detail, 'estouro');
  });

  test('exige base e instante, para que a função seja pura', () => {
    assert.throws(() => paraRespostaDeErro(new Error('x'), { baseUrl: BASE }), TypeError);
  });

  test('respostas de requisição inválida', () => {
    const opcoes = { baseUrl: BASE, instante: '2027-01-05T12:00:00Z' };
    const campos = respostaDeCamposInvalidos([{ campo: 'cst', mensagem: 'não deve ser nulo' }, { campo: 'ncm', mensagem: 'tamanho inválido' }], opcoes);
    assert.equal(campos.title, 'Campos inválidos.');
    assert.equal(campos.status, 400);
    assert.equal(campos.detail, 'Um ou mais campos são inválidos - [cst: não deve ser nulo] [ncm: tamanho inválido] ');
    const parametro = respostaDeParametroInvalido({ propriedade: 'data', valor: 'abc' }, opcoes);
    assert.equal(parametro.type, `${BASE}/errors/tipo-argumento-invalido`);
    assert.equal(parametro.detail, 'Parâmetro inválido [data: abc] ');
  });

  test('busca título e descrição por código REG, CAL e VAL', () => {
    assert.deepEqual(buscarPorCodigo('REG-002'), {
      codigo: 'REG-002',
      titulo: 'NCM não encontrada',
      descricao: 'O código NCM informado não foi localizado na base de nomenclaturas vigente para a data do fato gerador.',
    });
    assert.equal(buscarPorCodigo('CAL-007').titulo, 'Classificação tributária em desenvolvimento');
    assert.equal(buscarPorCodigo('VAL-001').titulo, 'Campo obrigatório não informado');
    assert.equal(buscarPorCodigo('REG-017'), undefined);
    assert.equal(buscarPorCodigo(null), undefined);
  });
});

describe('observabilidade', () => {
  test('erro de item usa código, título, campo padrão e estado do catálogo', () => {
    const erro = criarErro('NcmNaoEncontradaException', { ncm: '1', data: '2027-01-01' });
    assert.deepEqual(erroDeObservabilidade(erro, { indice: 2, baseUrl: BASE }), {
      estado: 'INCONSISTENCIA_ENTRADA',
      erro: {
        type: `${BASE}/api/calculadora/observabilidade/erros?codigo=REG-002`,
        title: 'NCM não encontrada',
        code: 'REG-002',
        pointer: '#/itens/2/ncm',
        detail: 'NCM de código 1 não encontrada para a data 2027-01-01',
      },
    });
  });

  test('erro sem campo padrão aponta para o item', () => {
    const { erro } = erroDeObservabilidade(criarErro('NcmNbsSimultaneasException'), { indice: 0, baseUrl: BASE });
    assert.equal(erro.pointer, '#/itens/0');
  });

  test('erro de operação usa o índice -1', () => {
    const { erro } = erroDeObservabilidade(criarErro('DataFatoGeradorNaoInformadaException'), { indice: -1, baseUrl: BASE });
    assert.equal(erro.pointer, '#/itens/-1');
    assert.equal(erro.code, 'REG-021');
  });

  test('classificação não implementada tem estado próprio', () => {
    const r = erroDeObservabilidade(criarErro('ErroFaltaImplementacaoException', { classificacao: '1' }), { indice: 1, baseUrl: BASE });
    assert.equal(r.estado, 'NAO_IMPLEMENTADO');
    assert.equal(r.erro.code, 'CAL-007');
    assert.equal(r.erro.pointer, '#/itens/1/cClassTrib');
  });

  test('erro sem código é relatado como CAL-999, com o título do tipo resolvido', () => {
    const xml = erroDeObservabilidade(criarErro('ErroXmlException', { erro: 'x' }), { indice: 3, baseUrl: BASE });
    assert.equal(xml.estado, 'FALHA_TECNICA');
    assert.equal(xml.erro.code, 'CAL-999');
    assert.equal(xml.erro.title, 'Erro de validação de XML');
    assert.equal(xml.erro.pointer, '#/itens/3');

    const generico = erroDeObservabilidade(new TypeError('nulo'), { indice: 3, baseUrl: BASE });
    assert.equal(generico.erro.code, 'CAL-999');
    assert.equal(generico.erro.title, 'Erro de sistema não previsto');
    assert.equal(generico.erro.detail, 'nulo');
  });

  test('um erro de domínio resulta em exatamente um erro por item', () => {
    const r = erroDeObservabilidade(criarErro('UfNaoEncontradaException', { siglaUf: 'XX' }), { indice: 0, baseUrl: BASE });
    assert.equal(Object.keys(r).length, 2);
    assert.equal(typeof r.erro, 'object');
  });

  test('validação de campo de item e de operação', () => {
    assert.equal(codigoDeValidacao('NotNull'), 'VAL-001');
    assert.equal(codigoDeValidacao('Outra'), 'VAL-000');
    const item = erroDeValidacao({ codigo: 'VAL-001', campo: 'cst', detalhe: "Campo 'cst' não deve ser nulo", indice: 0, baseUrl: BASE });
    assert.equal(item.estado, 'INCONSISTENCIA_ENTRADA');
    assert.equal(item.erro.pointer, '#/itens/0/cst');
    assert.equal(item.erro.title, 'Campo obrigatório não informado');
    assert.equal(item.erro.type, `${BASE}/api/calculadora/observabilidade/erros?codigo=VAL-001`);
    const global = erroDeValidacao({ codigo: 'VAL-003', campo: 'itens', detalhe: 'x', baseUrl: BASE, global: true });
    assert.equal(global.erro.pointer, '#/itens');
    assert.equal(global.erro.type, `${BASE}/calculadora/observabilidade/erros?codigo=VAL-003`);
  });

  test('ponteiro global converte índices e pontos', () => {
    assert.equal(ponteiroGlobal('itens[2].cst'), '#/itens/2/cst');
    assert.equal(ponteiroGlobal('municipio'), '#/municipio');
  });

  test('ponteiro do item é um ponteiro JSON também para campos aninhados', () => {
    assert.equal(ponteiroDoItem(0, 'impostoSeletivo.cst'), '#/itens/0/impostoSeletivo/cst');
    assert.equal(ponteiroDoItem(1, 'gComponentesBC.vProd'), '#/itens/1/gComponentesBC/vProd');
    assert.equal(ponteiroDoItem(2, 'cst'), '#/itens/2/cst');
    assert.equal(ponteiroDoItem(3), '#/itens/3');
  });

  test('resposta 422 reúne os erros de operação', () => {
    const { erro } = erroDeObservabilidade(criarErro('UfNaoEncontradaException', { siglaUf: 'XX' }), { indice: -1, baseUrl: BASE });
    assert.deepEqual(respostaDeErrosDoCalculo([erro], { instante: INSTANTE }), {
      type: 'about:blank',
      title: 'Erros no processamento do cálculo',
      status: 422,
      detail: 'O cálculo contém 1 erro(s).',
      timestamp: '2027-01-05T12:00:00.000Z',
      errors: [erro],
    });
  });

  test('os códigos VAL são 16 e únicos', () => {
    assert.equal(CODIGOS_VALIDACAO.length, 16);
    assert.equal(new Set(CODIGOS_VALIDACAO.map((c) => c.codigo)).size, 16);
  });
});
