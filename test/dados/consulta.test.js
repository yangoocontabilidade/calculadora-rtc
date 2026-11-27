import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { Decimal } from '../../src/numerico/index.js';
import { ErroDominio } from '../../src/erros/erro-dominio.js';
import { carregarDados, criarFonteEmMemoria, criarRepositorio, ErroCarregamentoDeDados } from '../../src/dados/index.js';
import { criarFonteArquivos } from '../../src/dados/fonte-arquivos.js';
import { COLUNAS_ESPERADAS } from '../../src/dados/colunas-esperadas.js';

const PASTA_DADOS = fileURLToPath(new URL('../../dados', import.meta.url));
const TABELAS = Object.keys(COLUNAS_ESPERADAS);

const fonteReal = criarFonteArquivos(PASTA_DADOS);
const dadosReais = await carregarDados(fonteReal);
const real = criarRepositorio(dadosReais);

const arquivosReais = Object.fromEntries(
  await Promise.all(TABELAS.map(async (tabela) => [`${tabela}.json`, await fonteReal.ler(`${tabela}.json`)])),
);

const textos = Object.fromEntries(
  await Promise.all(
    [...TABELAS.map((tabela) => `${tabela}.json`), 'MANIFESTO.json'].map(async (nome) => [
      nome,
      await readFile(join(PASTA_DADOS, nome), 'utf8'),
    ]),
  ),
);

/** Repositório sobre os dados reais em que algumas tabelas têm as linhas substituídas. */
async function repositorioCom(substituicoes) {
  const arquivos = { ...arquivosReais };
  for (const [tabela, linhas] of Object.entries(substituicoes)) {
    arquivos[`${tabela}.json`] = { ...arquivosReais[`${tabela}.json`], linhas };
  }
  const dados = await carregarDados(criarFonteEmMemoria(arquivos), { verificarManifesto: false });
  return criarRepositorio(dados);
}

function exigirErro(funcao, excecao, mensagem) {
  assert.throws(funcao, (erro) => {
    assert.ok(erro instanceof ErroDominio, `esperado ErroDominio, recebido ${erro}`);
    assert.equal(erro.excecao, excecao);
    assert.equal(erro.message, mensagem);
    return true;
  });
}

const texto = (decimal) => decimal.paraTexto();

describe('carga dos dados', () => {
  test('lê o conjunto real, confere o manifesto e converte decimais', () => {
    assert.equal(dadosReais.versaoConjuntoDados, '1.6.1-1');
    assert.equal(dadosReais.manifestoVerificado, true);
    const referencia = dadosReais.tabelas.aliquota_referencia[0];
    assert.ok(referencia.valor instanceof Decimal);
    assert.equal(texto(referencia.valor), '0.9');
    assert.equal(referencia.inicioVigencia, '2026-01-01');
  });

  test('traz 43 tratamentos e 193 classificações', () => {
    assert.equal(dadosReais.tabelas.tratamento_tributario.length, 43);
    assert.equal(dadosReais.tabelas.classificacao_tributaria.length, 193);
  });

  test('indicadores 0 e 1 viram booleanos e nulo é preservado', () => {
    const tratamento = dadosReais.tabelas.tratamento_tributario[2];
    assert.equal(tratamento.inPossuiPercentualReducao, true);
    assert.equal(tratamento.inPossuiAjuste, false);
    assert.equal(tratamento.expressaoPercentualDiferimento, null);
  });

  test('fonte em memória só oferece bytes quando todos os arquivos são texto', async () => {
    assert.equal(typeof criarFonteEmMemoria({ 'a.json': '{}' }).lerBytes, 'function');
    assert.equal(criarFonteEmMemoria({ 'a.json': {} }).lerBytes, undefined);
  });

  test('tabela exigida ausente interrompe o carregamento', async () => {
    const arquivos = { ...arquivosReais };
    delete arquivos['uf.json'];
    await assert.rejects(
      carregarDados(criarFonteEmMemoria(arquivos), { verificarManifesto: false }),
      (erro) => erro instanceof ErroCarregamentoDeDados && /uf\.json/.test(erro.message),
    );
  });

  test('coluna a mais ou a menos interrompe o carregamento', async () => {
    const original = arquivosReais['uf.json'];
    const comColunaExtra = {
      ...original,
      colunas: [...original.colunas, { nome: 'UF_EXTRA', tipoDeclarado: 'TEXT', decimal: false }],
      linhas: original.linhas.map((linha) => [...linha, 'x']),
    };
    const semColuna = {
      ...original,
      colunas: original.colunas.slice(0, 2),
      linhas: original.linhas.map((linha) => linha.slice(0, 2)),
    };
    for (const [conteudo, trecho] of [
      [comColunaExtra, /inesperadas \[UF_EXTRA\]/],
      [semColuna, /ausentes \[UF_SIGLA\]/],
    ]) {
      const fonte = criarFonteEmMemoria({ ...arquivosReais, 'uf.json': conteudo });
      await assert.rejects(
        carregarDados(fonte, { verificarManifesto: false }),
        (erro) => erro instanceof ErroCarregamentoDeDados && trecho.test(erro.message),
      );
    }
  });

  test('indicador fora de 0 e 1 é recusado', async () => {
    const original = arquivosReais['situacao_tributaria.json'];
    const posicao = original.colunas.findIndex((coluna) => coluna.nome === 'SITR_IND_GRED');
    const linhas = original.linhas.map((linha, indice) =>
      indice === 0 ? linha.map((valor, i) => (i === posicao ? 2 : valor)) : linha,
    );
    const fonte = criarFonteEmMemoria({ ...arquivosReais, 'situacao_tributaria.json': { ...original, linhas } });
    await assert.rejects(carregarDados(fonte, { verificarManifesto: false }), ErroCarregamentoDeDados);
  });

  describe('verificação do manifesto', () => {
    test('aceita arquivos idênticos aos do manifesto', async () => {
      const dados = await carregarDados(criarFonteEmMemoria(textos));
      assert.equal(dados.manifestoVerificado, true);
    });

    test('recusa arquivo alterado', async () => {
      const alterado = textos['ncm.json'].replace('Animais vivos.', 'Animais vivos!');
      assert.notEqual(alterado, textos['ncm.json']);
      await assert.rejects(
        carregarDados(criarFonteEmMemoria({ ...textos, 'ncm.json': alterado })),
        (erro) => erro instanceof ErroCarregamentoDeDados && /Hash divergente em ncm\.json/.test(erro.message),
      );
    });

    test('recusa contagem de linhas divergente', async () => {
      const manifesto = JSON.parse(textos['MANIFESTO.json']);
      manifesto.arquivos.find((entrada) => entrada.arquivo === 'uf.json').linhas += 1;
      const fonte = criarFonteEmMemoria({ ...textos, 'MANIFESTO.json': JSON.stringify(manifesto) });
      await assert.rejects(carregarDados(fonte), /Contagem divergente em uf\.json/);
    });

    test('pode ser desligada', async () => {
      const alterado = textos['ncm.json'].replace('Animais vivos.', 'Animais vivos!');
      const dados = await carregarDados(criarFonteEmMemoria({ ...textos, 'ncm.json': alterado }), {
        verificarManifesto: false,
      });
      assert.equal(dados.manifestoVerificado, false);
    });
  });
});

describe('data de referência', () => {
  test('exige o formato yyyy-MM-dd', () => {
    for (const data of ['2026-1-1', '01/01/2026', '', null, undefined, new Date()]) {
      assert.throws(() => real.buscarAliquotaReferencia(2, data), TypeError);
    }
  });
});

describe('alíquota de referência', () => {
  test('valores de 2026: CBS 0.9, IBS UF 0.1 e IBS município 0.0', () => {
    assert.equal(texto(real.buscarAliquotaReferencia(2, '2026-06-01')), '0.9');
    assert.equal(texto(real.buscarAliquotaReferencia(3, '2026-06-01')), '0.1');
    assert.equal(texto(real.buscarAliquotaReferencia(4, '2026-06-01')), '0.0');
  });

  test('vigência inclusiva nos dois extremos', () => {
    assert.equal(texto(real.buscarAliquotaReferencia(2, '2026-01-01')), '0.9');
    assert.equal(texto(real.buscarAliquotaReferencia(2, '2026-12-31')), '0.9');
  });

  test('antes de 2026 e de 2027 em diante não há linha', () => {
    for (const data of ['2025-12-31', '2027-01-01', '2033-06-01']) {
      exigirErro(
        () => real.buscarAliquotaReferencia(2, data),
        'AliquotaReferenciaNaoEncontradaException',
        `Alíquota de referência não encontrada para o tributo com id 2 e data ${data}`,
      );
    }
  });

  test('o Imposto Seletivo não tem alíquota de referência', () => {
    exigirErro(
      () => real.buscarAliquotaReferencia(1, '2026-06-01'),
      'AliquotaReferenciaNaoEncontradaException',
      'Alíquota de referência não encontrada para o tributo com id 1 e data 2026-06-01',
    );
  });

  test('duas linhas vigentes são resultado não único', async () => {
    const repositorio = await repositorioCom({
      aliquota_referencia: [
        [1, '0.9', '2026-01-01', '2026-12-31', 2],
        [9, '1.0', '2026-06-01', null, 2],
      ],
    });
    assert.equal(texto(repositorio.buscarAliquotaReferencia(2, '2026-05-31')), '0.9');
    assert.throws(
      () => repositorio.buscarAliquotaReferencia(2, '2026-06-01'),
      (erro) => erro.excecao === 'IncorrectResultSizeDataAccessException' && /2 results/.test(erro.message),
    );
  });
});

describe('alíquota padrão sobre a referência', () => {
  test('com a tabela vazia vale a referência, com ou sem UF e município', () => {
    for (const [uf, municipio] of [[null, null], [35, null], [35, 3550308]]) {
      const resultado = real.buscarAliquotaPadrao(2, uf, municipio, '2026-06-01');
      assert.equal(texto(resultado.valorReferencia), '0.9');
      assert.equal(resultado.valorPadrao, null);
      assert.equal(resultado.formaAplicacao, null);
      assert.equal(texto(resultado.valorAplicavel), '0.9');
    }
  });

  test('sem referência vigente lança a exceção com UF, município e data', () => {
    exigirErro(
      () => real.buscarAliquotaPadrao(2, 35, null, '2027-01-01'),
      'AliquotaNaoEncontradaException',
      'Alíquota de referencia ou padrão não encontrada para o tributo com id 2, UF 35, município null e data 2027-01-01',
    );
  });

  describe('com linhas de padrão', () => {
    const referencia = [[1, '0.9', '2026-01-01', '2026-12-31', 2]];
    // linhas de padrão: id, valor, município, UF, referência, forma, início, fim

    test('acréscimo soma à referência', async () => {
      const repositorio = await repositorioCom({
        aliquota_referencia: referencia,
        aliquota_padrao: [[10, '0.5', null, 35, 1, 'ACRESCIMO', '2026-01-01', null]],
      });
      const resultado = repositorio.buscarAliquotaPadrao(2, 35, null, '2026-06-01');
      assert.equal(texto(resultado.valorPadrao), '1.4');
      assert.equal(resultado.formaAplicacao, 'ACRESCIMO');
      assert.equal(texto(resultado.valorAplicavel), '1.4');
      assert.equal(texto(resultado.valorReferencia), '0.9');
    });

    test('decréscimo subtrai e substituição troca o valor', async () => {
      const repositorio = await repositorioCom({
        aliquota_referencia: referencia,
        aliquota_padrao: [
          [10, '0.4', null, 35, 1, 'DECRESCIMO', '2026-01-01', null],
          [11, '0.25', null, 33, 1, 'SUBSTITUICAO', '2026-01-01', null],
        ],
      });
      assert.equal(texto(repositorio.buscarAliquotaPadrao(2, 35, null, '2026-06-01').valorAplicavel), '0.5');
      assert.equal(texto(repositorio.buscarAliquotaPadrao(2, 33, null, '2026-06-01').valorAplicavel), '0.25');
    });

    test('UF e município são comparados por igualdade exata, com nulos', async () => {
      const repositorio = await repositorioCom({
        aliquota_referencia: referencia,
        aliquota_padrao: [
          [10, '1.0', null, null, 1, 'SUBSTITUICAO', '2026-01-01', null],
          [11, '2.0', null, 35, 1, 'SUBSTITUICAO', '2026-01-01', null],
          [12, '3.0', 3550308, 35, 1, 'SUBSTITUICAO', '2026-01-01', null],
        ],
      });
      const aplicavel = (uf, municipio) =>
        texto(repositorio.buscarAliquotaPadrao(2, uf, municipio, '2026-06-01').valorAplicavel);
      assert.equal(aplicavel(null, null), '1.0');
      assert.equal(aplicavel(35, null), '2.0');
      assert.equal(aplicavel(35, 3550308), '3.0');
      assert.equal(aplicavel(33, null), '0.9', 'UF sem linha própria não herda a linha nacional');
      assert.equal(aplicavel(35, 3509502), '0.9', 'município sem linha própria não herda a da UF');
      assert.equal(aplicavel(null, 3550308), '0.9');
    });

    test('padrão fora de vigência não elimina a referência', async () => {
      const repositorio = await repositorioCom({
        aliquota_referencia: referencia,
        aliquota_padrao: [[10, '1.0', null, 35, 1, 'SUBSTITUICAO', '2026-03-01', '2026-03-31']],
      });
      const aplicavel = (data) => texto(repositorio.buscarAliquotaPadrao(2, 35, null, data).valorAplicavel);
      assert.equal(aplicavel('2026-02-28'), '0.9');
      assert.equal(aplicavel('2026-03-01'), '1.0');
      assert.equal(aplicavel('2026-03-31'), '1.0');
      assert.equal(aplicavel('2026-04-01'), '0.9');
    });

    test('valor aplicável negativo é recusado', async () => {
      const repositorio = await repositorioCom({
        aliquota_referencia: referencia,
        aliquota_padrao: [[10, '1.5', null, 35, 1, 'DECRESCIMO', '2026-01-01', null]],
      });
      exigirErro(
        () => repositorio.buscarAliquotaPadrao(2, 35, null, '2026-06-01'),
        'AliquotaNegativaException',
        'Alíquota aplicável resultante não pode ter valor negativo',
      );
    });

    test('padrão negativo e referência negativa são recusados', async () => {
      const negativoNoPadrao = await repositorioCom({
        aliquota_referencia: referencia,
        aliquota_padrao: [[10, '-0.1', null, 35, 1, 'ACRESCIMO', '2026-01-01', null]],
      });
      exigirErro(
        () => negativoNoPadrao.buscarAliquotaPadrao(2, 35, null, '2026-06-01'),
        'AliquotaNegativaException',
        'Alíquota padrão não pode ter valor negativo',
      );
      const negativoNaReferencia = await repositorioCom({
        aliquota_referencia: [[1, '-0.9', '2026-01-01', null, 2]],
      });
      exigirErro(
        () => negativoNaReferencia.buscarAliquotaPadrao(2, null, null, '2026-06-01'),
        'AliquotaNegativaException',
        'Alíquota de referência não pode ter valor negativo',
      );
    });

    test('forma de aplicação desconhecida não é tratada', async () => {
      const repositorio = await repositorioCom({
        aliquota_referencia: referencia,
        aliquota_padrao: [[10, '1.0', null, 35, 1, 'OUTRA', '2026-01-01', null]],
      });
      exigirErro(
        () => repositorio.buscarAliquotaPadrao(2, 35, null, '2026-06-01'),
        'FormaAplicacaoNaoTratadaException',
        'Forma de aplicação da alíquota própria não tratada',
      );
    });

    test('duas linhas de padrão para o mesmo local são resultado não único', async () => {
      const repositorio = await repositorioCom({
        aliquota_referencia: referencia,
        aliquota_padrao: [
          [10, '1.0', null, 35, 1, 'SUBSTITUICAO', '2026-01-01', null],
          [11, '2.0', null, 35, 1, 'SUBSTITUICAO', '2026-01-01', null],
        ],
      });
      assert.throws(
        () => repositorio.buscarAliquotaPadrao(2, 35, null, '2026-06-01'),
        (erro) => erro.excecao === 'IncorrectResultSizeDataAccessException',
      );
    });
  });
});

describe('alíquota ad valorem por classificação', () => {
  test('valores de 2026 das classificações 5, 6 e 67', () => {
    const valor = (tributo, classificacao) =>
      texto(real.buscarAliquotaAdValoremPorClassificacao(tributo, classificacao, '2026-06-01'));
    assert.deepEqual([2, 3, 4].map((t) => valor(t, 5)), ['0.9', '0.1', '0.0']);
    assert.deepEqual([2, 3, 4].map((t) => valor(t, 6)), ['0.9', '0.1', '0.0']);
    assert.deepEqual([2, 3, 4].map((t) => valor(t, 67)), ['3.285', '0.365', '0.0']);
  });

  test('fora da vigência, sem linha ou sem classificação devolve nulo', () => {
    assert.equal(real.buscarAliquotaAdValoremPorClassificacao(2, 5, '2025-12-31'), null);
    assert.equal(real.buscarAliquotaAdValoremPorClassificacao(2, 5, '2027-01-01'), null);
    assert.equal(real.buscarAliquotaAdValoremPorClassificacao(2, 1, '2026-06-01'), null);
    assert.equal(real.buscarAliquotaAdValoremPorClassificacao(2, null, '2026-06-01'), null);
  });

  test('linhas do Imposto Seletivo não casam por classificação', () => {
    assert.equal(real.buscarAliquotaAdValoremPorClassificacao(1, 5, '2027-06-01'), null);
  });

  test('duas linhas vigentes lançam o erro genérico de validação', async () => {
    const repositorio = await repositorioCom({
      aliquota_ad_valorem: [
        [1, '0.9', 2, '2026-01-01', '2026-12-31', 5],
        [2, '0.8', 2, '2026-06-01', '2026-12-31', 5],
      ],
    });
    assert.equal(texto(repositorio.buscarAliquotaAdValoremPorClassificacao(2, 5, '2026-05-31')), '0.9');
    exigirErro(
      () => repositorio.buscarAliquotaAdValoremPorClassificacao(2, 5, '2026-06-01'),
      'ErroGenericoValidacaoException',
      'Consulta retornou múltiplos valores quando apenas um era esperado.',
    );
  });

  test('linha com valor nulo é indistinguível de ausência', async () => {
    const repositorio = await repositorioCom({
      aliquota_ad_valorem: [[1, null, 2, '2026-01-01', null, 5]],
    });
    assert.equal(repositorio.buscarAliquotaAdValoremPorClassificacao(2, 5, '2026-06-01'), null);
  });
});

describe('alíquota ad valorem de serviço por NBS', () => {
  const NBS_COMPLETA = '122012000';
  const NBS_CURTA = '12201';
  const valores = [
    [801, '1.5', 1, '2027-01-01', null, null],
    [802, '2.5', 1, '2027-01-01', null, null],
  ];
  const DATA = '2027-06-01';

  test('tabela vazia no conjunto real: sem linha e sem incidência', () => {
    assert.equal(real.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, DATA), null);
    assert.equal(real.existeNbsAdValorem(NBS_COMPLETA, 1, DATA), false);
  });

  test('uma linha cujo código é prefixo da NBS é a escolhida', async () => {
    const repositorio = await repositorioCom({
      aliquota_ad_valorem: valores,
      aliquota_ad_valorem_servico: [[1, NBS_CURTA, 801, '2027-01-01', '2027-12-31']],
    });
    assert.equal(texto(repositorio.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, DATA).valor), '1.5');
    assert.equal(texto(repositorio.buscarValorAdValoremServico(NBS_COMPLETA, 1, null, DATA)), '1.5');
    assert.equal(repositorio.existeNbsAdValorem(NBS_COMPLETA, 1, DATA), true);
    assert.equal(repositorio.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, '2027-12-31') !== null, true);
    assert.equal(repositorio.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, '2028-01-01'), null);
    assert.equal(repositorio.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, '2026-12-31'), null);
  });

  test('duas linhas restantes dão erro mesmo com comprimentos diferentes, pois não há limite', async () => {
    const repositorio = await repositorioCom({
      aliquota_ad_valorem: valores,
      aliquota_ad_valorem_servico: [
        [1, NBS_CURTA, 801, '2027-01-01', null],
        [2, NBS_COMPLETA, 802, '2027-01-01', null],
      ],
    });
    exigirErro(
      () => repositorio.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, DATA),
      'ErroGenericoValidacaoException',
      'Consulta retornou múltiplos valores quando apenas um era esperado.',
    );
    assert.equal(repositorio.existeNbsAdValorem(NBS_COMPLETA, 1, DATA), true, 'a existência não usa limite');
  });

  test('exceção vigente elimina só a linha ligada e a outra passa a ser a única', async () => {
    const repositorio = await repositorioCom({
      aliquota_ad_valorem: valores,
      aliquota_ad_valorem_servico: [
        [1, NBS_CURTA, 801, '2027-01-01', null],
        [2, NBS_COMPLETA, 802, '2027-01-01', null],
      ],
      excecao_ad_valorem_servico: [[1, NBS_COMPLETA, 2, '2027-01-01', null]],
    });
    assert.equal(texto(repositorio.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, DATA).valor), '1.5');
  });

  test('exceção fora da vigência não elimina', async () => {
    const repositorio = await repositorioCom({
      aliquota_ad_valorem: valores,
      aliquota_ad_valorem_servico: [[1, NBS_COMPLETA, 802, '2027-01-01', null]],
      excecao_ad_valorem_servico: [[1, NBS_COMPLETA, 1, '2027-01-01', '2027-03-31']],
    });
    assert.equal(repositorio.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, '2027-03-31'), null);
    assert.equal(texto(repositorio.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, '2027-04-01').valor), '2.5');
  });

  test('exceção de código que não cobre a NBS nem a linha não elimina', async () => {
    const repositorio = await repositorioCom({
      aliquota_ad_valorem: valores,
      aliquota_ad_valorem_servico: [[1, NBS_COMPLETA, 802, '2027-01-01', null]],
      excecao_ad_valorem_servico: [[1, '99999', 1, '2027-01-01', null]],
    });
    assert.notEqual(repositorio.buscarAliquotaAdValoremServico(NBS_COMPLETA, 1, null, DATA), null);
  });

  test('a classificação informada filtra as linhas; nula não filtra', async () => {
    const repositorio = await repositorioCom({
      aliquota_ad_valorem: [
        [801, '1.5', 1, '2027-01-01', null, 7],
        [802, '2.5', 1, '2027-01-01', null, 8],
      ],
      aliquota_ad_valorem_servico: [
        [1, NBS_CURTA, 801, '2027-01-01', null],
        [2, NBS_COMPLETA, 802, '2027-01-01', null],
      ],
    });
    assert.equal(texto(repositorio.buscarValorAdValoremServico(NBS_COMPLETA, 1, 7, DATA)), '1.5');
    assert.equal(texto(repositorio.buscarValorAdValoremServico(NBS_COMPLETA, 1, 8, DATA)), '2.5');
    assert.equal(repositorio.buscarValorAdValoremServico(NBS_COMPLETA, 1, 9, DATA), null);
    assert.throws(() => repositorio.buscarValorAdValoremServico(NBS_COMPLETA, 1, null, DATA), /múltiplos valores/);
  });

  test('exige que a NBS exista e que o tributo coincida', async () => {
    const repositorio = await repositorioCom({
      aliquota_ad_valorem: valores,
      aliquota_ad_valorem_servico: [[1, '99999', 801, '2027-01-01', null]],
    });
    assert.equal(repositorio.buscarAliquotaAdValoremServico('999999999', 1, null, DATA), null, 'NBS inexistente');
    const comLinha = await repositorioCom({
      aliquota_ad_valorem: valores,
      aliquota_ad_valorem_servico: [[1, NBS_CURTA, 801, '2027-01-01', null]],
    });
    assert.equal(comLinha.buscarAliquotaAdValoremServico(NBS_COMPLETA, 2, null, DATA), null, 'outro tributo');
    assert.equal(comLinha.buscarAliquotaAdValoremServico(null, 1, null, DATA), null, 'NBS nula');
  });
});

describe('alíquotas de produto por NCM', () => {
  const DATA = '2027-06-01';

  describe('conjunto real', () => {
    test('ad valorem do IS: linha existe e o valor é nulo', () => {
      assert.deepEqual(real.buscarAliquotaAdValoremProduto('87032100', 1, DATA), { valor: null });
      assert.equal(real.existeNcmAdValorem('87032100', 1, DATA), true);
    });

    test('vigência de 2027-01-01 a 2033-12-31, inclusiva', () => {
      assert.equal(real.buscarAliquotaAdValoremProduto('87032100', 1, '2026-12-31'), null);
      assert.notEqual(real.buscarAliquotaAdValoremProduto('87032100', 1, '2027-01-01'), null);
      assert.notEqual(real.buscarAliquotaAdValoremProduto('87032100', 1, '2033-12-31'), null);
      assert.equal(real.buscarAliquotaAdValoremProduto('87032100', 1, '2034-01-01'), null);
      assert.equal(real.existeNcmAdValorem('87032100', 1, '2026-12-31'), false);
    });

    test('tributo diferente e NCM fora da tabela de NCM não casam', () => {
      assert.equal(real.buscarAliquotaAdValoremProduto('87032100', 2, DATA), null);
      assert.equal(real.existeNcmAdValorem('87032100', 2, DATA), false);
      assert.equal(real.buscarAliquotaAdValoremProduto('00000000', 1, DATA), null);
    });

    test('a linha de prefixo 8802 cobre NCM sem linha própria; a exceção da linha 303 é inócua', () => {
      assert.notEqual(real.buscarAliquotaAdValoremProduto('88026000', 1, DATA), null);
      assert.notEqual(real.buscarAliquotaAdValoremProduto('88021100', 1, DATA), null);
    });

    test('ad rem: valor nulo e sigla da unidade de medida', () => {
      assert.deepEqual(real.buscarAliquotaAdRemProduto('24021000', 1, DATA), { valor: null, unidadeMedida: 'VN' });
      assert.deepEqual(real.buscarAliquotaAdRemProduto('24022000', 1, DATA), { valor: null, unidadeMedida: 'VN' });
      assert.equal(real.buscarAliquotaAdRemProduto('24021000', 1, '2026-12-31'), null);
      assert.equal(real.buscarAliquotaAdRemProduto('24021000', 2, DATA), null);
    });
  });

  describe('prefixo mais longo e exceções', () => {
    const aliquotas = [
      [901, '1.5', 1, '2027-01-01', null, null],
      [902, '2.5', 1, '2027-01-01', null, null],
      [903, '9.0', 2, '2027-01-01', null, null],
    ];
    const produtos = [
      [1, '8802', 901, '2027-01-01', null],
      [2, '88021100', 902, '2027-01-01', null],
      [3, '88021100', 903, '2027-01-01', null],
    ];
    const valorDe = (repositorio, ncm = '88021100', data = DATA) =>
      repositorio.buscarAliquotaAdValoremProduto(ncm, 1, data)?.valor?.paraTexto() ?? null;
    const com = (excecoes) =>
      repositorioCom({
        aliquota_ad_valorem: aliquotas,
        aliquota_ad_valorem_produto: produtos,
        excecao_ad_valorem_produto: excecoes,
      });

    test('o prefixo mais longo vence', async () => {
      const repositorio = await com([]);
      assert.equal(valorDe(repositorio), '2.5');
    });

    test('o tributo da alíquota ligada decide: tributo 2 usa a linha própria dele', async () => {
      const repositorio = await com([]);
      assert.equal(repositorio.buscarAliquotaAdValoremProduto('88021100', 2, DATA).valor.paraTexto(), '9.0');
      assert.equal(repositorio.buscarAliquotaAdValoremProduto('88021100', 3, DATA), null);
    });

    test('exceção da linha longa a elimina e a linha mais curta passa a valer', async () => {
      const repositorio = await com([[1, '88021100', 2, '2027-01-01', null]]);
      assert.equal(valorDe(repositorio), '1.5');
    });

    test('exceção da linha curta a elimina e a longa permanece', async () => {
      const repositorio = await com([[1, '8802', 1, '2027-01-01', null]]);
      assert.equal(valorDe(repositorio), '2.5');
    });

    test('exceção só afeta a linha a que está ligada, mesmo que cubra o NCM da outra', async () => {
      const repositorio = await com([[1, '88021100', 1, '2027-01-01', null]]);
      assert.equal(valorDe(repositorio), '2.5', 'ligada à linha curta, a exceção não remove a longa');
    });

    test('exceção cujo código não é prefixo do NCM nem da linha não elimina', async () => {
      const repositorio = await com([[1, '88026000', 2, '2027-01-01', null]]);
      assert.equal(valorDe(repositorio), '2.5');
    });

    test('exceção com código mais curto que a linha, prefixo do NCM, elimina', async () => {
      const repositorio = await com([[1, '8802', 2, '2027-01-01', null]]);
      assert.equal(valorDe(repositorio), '1.5');
    });

    test('exceção respeita os limites de vigência', async () => {
      const repositorio = await com([[1, '88021100', 2, '2027-03-01', '2027-03-31']]);
      assert.equal(valorDe(repositorio, '88021100', '2027-02-28'), '2.5');
      assert.equal(valorDe(repositorio, '88021100', '2027-03-01'), '1.5');
      assert.equal(valorDe(repositorio, '88021100', '2027-03-31'), '1.5');
      assert.equal(valorDe(repositorio, '88021100', '2027-04-01'), '2.5');
    });

    test('exceção em todas as linhas deixa o resultado vazio', async () => {
      const repositorio = await com([
        [1, '88021100', 2, '2027-01-01', null],
        [2, '8802', 1, '2027-01-01', null],
      ]);
      assert.equal(valorDe(repositorio), null);
      assert.equal(repositorio.existeNcmAdValorem('88021100', 1, DATA), false);
    });

    test('NCM que não está na tabela de NCM não casa, mesmo com prefixo cadastrado', async () => {
      const repositorio = await com([]);
      assert.equal(valorDe(repositorio, '88022000'), null);
    });

    test('empate de comprimento fica com a primeira linha da tabela', async () => {
      const repositorio = await repositorioCom({
        aliquota_ad_valorem: aliquotas,
        aliquota_ad_valorem_produto: [
          [1, '88021100', 902, '2027-01-01', null],
          [2, '88021100', 901, '2027-01-01', null],
        ],
      });
      assert.equal(valorDe(repositorio), '2.5');
    });

    test('ad rem: unidade de medida inexistente descarta a linha', async () => {
      const repositorio = await repositorioCom({
        aliquota_ad_rem: [[1, '1.25', 99, 1, '2027-01-01', null]],
        aliquota_ad_rem_produto: [[1, '24021000', 1, '2027-01-01', null]],
      });
      assert.equal(repositorio.buscarAliquotaAdRemProduto('24021000', 1, DATA), null);
      const comUnidade = await repositorioCom({
        aliquota_ad_rem: [[1, '1.25', 4, 1, '2027-01-01', null]],
        aliquota_ad_rem_produto: [[1, '24021000', 1, '2027-01-01', null]],
      });
      assert.deepEqual(
        { ...comUnidade.buscarAliquotaAdRemProduto('24021000', 1, DATA), valor: undefined },
        { valor: undefined, unidadeMedida: 'KG' },
      );
      assert.equal(texto(comUnidade.buscarAliquotaAdRemProduto('24021000', 1, DATA).valor), '1.25');
    });
  });
});

describe('percentual de redução', () => {
  test('classificação 7 reduz 60 por cento nos três tributos', () => {
    for (const tributo of [2, 3, 4]) {
      assert.equal(texto(real.buscarPercentualReducao(7, tributo, '2026-06-01')), '60.0');
    }
  });

  test('classificação 1 tem redução zero e vigência sem fim', () => {
    assert.equal(texto(real.buscarPercentualReducao(1, 2, '2026-01-01')), '0.0');
    assert.equal(texto(real.buscarPercentualReducao(1, 2, '2099-12-31')), '0.0');
  });

  test('antes de 2026 lança a exceção sem o tributo na mensagem', () => {
    exigirErro(
      () => real.buscarPercentualReducao(7, 2, '2025-12-31'),
      'PercentualReducaoNaoEncontradoException',
      'Percentual de redução não encontrado para classificação tributária com id 7 e data 2025-12-31',
    );
  });

  test('linhas de um único dia (classificação 64) respeitam os dois limites', () => {
    assert.equal(texto(real.buscarPercentualReducao(64, 2, '2026-01-01')), '0.0');
    assert.throws(() => real.buscarPercentualReducao(64, 2, '2026-01-02'), ErroDominio);
  });

  test('classificação sem percentual lança a exceção', () => {
    assert.throws(() => real.buscarPercentualReducao(99999, 2, '2026-06-01'), ErroDominio);
  });

  test('duas linhas vigentes são resultado não único', async () => {
    const repositorio = await repositorioCom({
      percentual_reducao: [
        [1, 7, 2, '10.0', '2026-01-01', null],
        [2, 7, 2, '20.0', '2026-06-01', null],
      ],
    });
    assert.equal(texto(repositorio.buscarPercentualReducao(7, 2, '2026-05-31')), '10.0');
    assert.throws(
      () => repositorio.buscarPercentualReducao(7, 2, '2026-06-01'),
      (erro) => erro.excecao === 'IncorrectResultSizeDataAccessException',
    );
  });
});

describe('redutor de compra governamental', () => {
  test('o conjunto real tem uma linha com valor 0.0 e sem fim', () => {
    const [linha, ...demais] = real.listarRedutoresCompraGovernamental();
    assert.equal(demais.length, 0);
    assert.equal(texto(linha.valor), '0.0');
    assert.equal(linha.inicioVigencia, '2026-01-01');
    assert.equal(linha.fimVigencia, null);
  });

  test('com ente informado devolve 0.0 de 2026-01-01 em diante', () => {
    for (const data of ['2026-01-01', '2030-05-05', '2099-12-31']) {
      assert.equal(texto(real.buscarValorRedutorCompraGovernamental('MUNICIPIO', data)), '0.0');
    }
  });

  test('sem ente devolve zero de escala 0 sem consultar, mesmo fora da vigência', () => {
    const zero = real.buscarValorRedutorCompraGovernamental(null, '2020-01-01');
    assert.equal(zero.paraTexto(), '0');
    assert.equal(zero.escala, 0);
  });

  test('com ente e sem linha vigente lança RuntimeException', () => {
    exigirErro(
      () => real.buscarValorRedutorCompraGovernamental('UNIAO', '2025-12-31'),
      'RuntimeException',
      'Redutor de compra governamental não encontrada.',
    );
  });
});

describe('percentual de transferência de CBS', () => {
  test('seis linhas contínuas de 2026 em diante, sem lacuna', () => {
    const esperado = [
      ['2026-01-01', '0.0'],
      ['2028-12-31', '0.0'],
      ['2029-01-01', '10.0'],
      ['2029-12-31', '10.0'],
      ['2030-01-01', '20.0'],
      ['2031-12-31', '30.0'],
      ['2032-12-31', '40.0'],
      ['2033-01-01', '100.0'],
      ['2099-12-31', '100.0'],
    ];
    assert.equal(real.listarTransferenciasCbs().length, 6);
    for (const [data, valor] of esperado) {
      assert.equal(texto(real.buscarPercentualTransferenciaCbs(data)), valor, data);
    }
  });

  test('o histórico sai ordenado pelo início de vigência', () => {
    const inicios = real.listarTransferenciasCbs().map((linha) => linha.inicioVigencia);
    assert.deepEqual(inicios, [...inicios].sort());
    assert.equal(inicios[0], '2026-01-01');
  });

  test('antes de 2026 lança RuntimeException', () => {
    exigirErro(
      () => real.buscarPercentualTransferenciaCbs('2025-12-31'),
      'RuntimeException',
      'Percentual de transferência de CBS para ente federativo não encontrada.',
    );
  });
});

describe('classificação tributária', () => {
  test('por código e tributo, com a situação e a vigência', () => {
    assert.deepEqual(real.buscarClassificacaoTributariaCbsIbs('000001', '2026-06-01'), {
      id: 1,
      codigo: '000001',
      nomenclatura: 'NBS ou NCM',
      cst: '000',
    });
  });

  test('o mesmo código existe para CBS e IBS (id 1) e para o IS (id 139, desde 2027)', () => {
    assert.equal(real.buscarClassificacaoTributariaImpostoSeletivo('000001', '2027-06-01').id, 139);
    exigirErro(
      () => real.buscarClassificacaoTributariaImpostoSeletivo('000001', '2026-12-31'),
      'ClassificacaoTributariaNaoEncontradaException',
      'Classificação tributária não encontrada para código 000001 e data 2026-12-31 (Imposto Seletivo)',
    );
  });

  test('classificação de um único dia (220001): limites inclusivos', () => {
    assert.equal(real.buscarClassificacaoTributariaCbsIbs('220001', '2026-01-01').id, 64);
    exigirErro(
      () => real.buscarClassificacaoTributariaCbsIbs('220001', '2026-01-02'),
      'ClassificacaoTributariaNaoEncontradaException',
      'Classificação tributária não encontrada para código 220001 e data 2026-01-02 (CBS e IBS)',
    );
  });

  test('código inexistente lança a exceção com o tipo de tributo', () => {
    exigirErro(
      () => real.buscarClassificacaoTributariaCbsIbs('999999', '2026-06-01'),
      'ClassificacaoTributariaNaoEncontradaException',
      'Classificação tributária não encontrada para código 999999 e data 2026-06-01 (CBS e IBS)',
    );
  });

  test('dois vínculos vigentes da situação com o mesmo tributo são resultado não único', async () => {
    const vinculos = arquivosReais['tributo_situacao_tributaria.json'].linhas;
    const repetido = [...vinculos, [9999, 1, 2, '2026-01-01', null]];
    const repositorio = await repositorioCom({ tributo_situacao_tributaria: repetido });
    assert.throws(
      () => repositorio.buscarClassificacaoTributariaCbsIbs('000001', '2026-06-01'),
      (erro) => erro.excecao === 'IncorrectResultSizeDataAccessException',
    );
  });

  test('dados para o cálculo: tipo de alíquota e indicadores, sem vigência', () => {
    const padrao = real.buscarClassificacaoTributariaParaCalculo(1);
    assert.equal(padrao.tipoAliquota, 'Padrão');
    assert.equal(padrao.inGrupoReducao, false);
    assert.equal(real.buscarClassificacaoTributariaParaCalculo(67).tipoAliquota, 'Fixa');
    assert.equal(real.buscarClassificacaoTributariaParaCalculo(5).tipoAliquota, 'Uniforme setorial');
    assert.equal(real.buscarClassificacaoTributariaParaCalculo(139).codigo, '000001');
  });

  test('id inexistente lança a exceção', () => {
    exigirErro(
      () => real.buscarClassificacaoTributariaParaCalculo(99999),
      'ClassificacaoTributariaNaoEncontradaException',
      'Classificação tributária não encontrada para id 99999',
    );
  });
});

describe('tratamentos', () => {
  test('tratamento da classificação na data', () => {
    assert.deepEqual(real.buscarTratamentoClassificacao(1, '2026-06-01'), {
      tratamentoId: 3,
      classificacaoId: 1,
      inIncompativelComSuspensao: false,
      inExigeGrupoDesoneracao: false,
    });
    assert.equal(real.buscarTratamentoClassificacao(194, '2026-01-01').tratamentoId, 42);
  });

  test('antes do início da vigência lança a exceção', () => {
    exigirErro(
      () => real.buscarTratamentoClassificacao(1, '2025-12-31'),
      'TratamentoClassificacaoNaoEncontradoException',
      'Tratamento tributário não encontrado para classificação tributária com id 1 e data 2025-12-31',
    );
  });

  test('os 43 tratamentos são encontrados por id, sem vigência', () => {
    for (let id = 1; id <= 43; id += 1) {
      assert.equal(real.buscarTratamentoTributario(id).id, id);
    }
  });

  test('id inexistente lança a exceção', () => {
    exigirErro(
      () => real.buscarTratamentoTributario(44),
      'TratamentoTributarioNaoEncontradoException',
      'Tratamento tributário com id 44 não encontrado',
    );
  });

  test('texto vazio e nulo das expressões continuam distintos', () => {
    assert.equal(real.buscarTratamentoTributario(1).expressaoAliquota, null);
    assert.equal(real.buscarTratamentoTributario(2).expressaoAliquota, '');
    assert.equal(real.buscarTratamentoTributario(3).expressaoAliquota, 'aliquota');
  });
});

describe('situação tributária (CST)', () => {
  test('existe para CBS e IBS, e o Imposto Seletivo só vigora desde 2027', () => {
    assert.equal(real.existeCst('000', 2, '2026-06-01'), true);
    assert.equal(real.existeCst('000', 1, '2026-06-01'), false);
    assert.equal(real.existeCst('000', 1, '2027-01-01'), true);
    assert.equal(real.existeCst('999', 2, '2026-06-01'), false);
  });

  test('validação lança a exceção com o nome do tributo', () => {
    exigirErro(
      () => real.validarCst('999', 2, '2026-06-01'),
      'SituacaoTributariaNaoEncontradaException',
      'Situação tributária (CST) não encontrada para código 999 e data 2026-06-01 (CBS e IBS)',
    );
    exigirErro(
      () => real.validarCst('000', 1, '2026-06-01'),
      'SituacaoTributariaNaoEncontradaException',
      'Situação tributária (CST) não encontrada para código 000 e data 2026-06-01 (Imposto Seletivo)',
    );
    assert.doesNotThrow(() => real.validarCst('000', 2, '2026-06-01'));
  });

  test('consulta da entidade devolve a situação ou nulo', () => {
    assert.equal(real.consultarSituacaoTributariaPorCodigo('000', 2, '2026-06-01').id, 1);
    assert.equal(real.consultarSituacaoTributariaPorCodigo('000', 1, '2026-06-01'), null);
    assert.equal(real.consultarSituacaoTributariaPorCodigo('999', 2, '2026-06-01'), null);
  });

  test('tributo da situação: primeiro vínculo vigente', () => {
    assert.equal(real.buscarTributoDaSituacao(1, '2026-06-01'), 2);
  });

  test('sem vínculo, o tributo não é encontrado', () => {
    exigirErro(
      () => real.buscarTributoDaSituacao(99999, '2026-06-01'),
      'TributoSituacaoTributariaNaoEncontradoException',
      'Tributo não encontrado para situação tributária com id 99999 e data 2026-06-01',
    );
  });
});

describe('fundamentação da classificação', () => {
  test('texto curto da fundamentação e memória de cálculo da classificação', () => {
    const resultado = real.buscarFundamentacaoClassificacao(1, '2026-06-01');
    assert.equal(resultado.textoCurto, 'LC 214/2025');
    assert.match(resultado.memoriaCalculo, /^Operação de consumo com enquadramento legal em \[norma\]/);
  });

  test('antes da vigência lança a exceção', () => {
    exigirErro(
      () => real.buscarFundamentacaoClassificacao(1, '2025-12-31'),
      'FundamentacaoClassificacaoNaoEncontradaException',
      'Fundamentação legal não encontrada para classificação tributária de id 1 e data 2025-12-31',
    );
  });
});

describe('tipo de documento fiscal', () => {
  test('NF-e (55) é encontrada pelo código do modelo', () => {
    const tipo = real.buscarTipoDfePorTipo(55, '2026-06-01');
    assert.equal(tipo.id, 2);
    assert.equal(tipo.sigla, 'NF-e');
  });

  test('sem código devolve nulo', () => {
    assert.equal(real.buscarTipoDfePorTipo(null, '2026-06-01'), null);
  });

  test('NF-e ABI (77) e DERE (94) não têm tratamento na calculadora', () => {
    exigirErro(
      () => real.buscarTipoDfePorTipo(77, '2026-06-01'),
      'ErroFaltaImplementacaoException',
      'Tipo de documento fiscal (tpDoc) de código 77 (NFe ABI) não possui tratamento implementado na Calculadora',
    );
    exigirErro(
      () => real.buscarTipoDfePorTipo(94, '2026-06-01'),
      'ErroFaltaImplementacaoException',
      'Tipo de documento fiscal (tpDoc) de código 94 (DERE) não possui tratamento implementado na Calculadora',
    );
  });

  test('código inexistente ou fora da vigência lança a exceção', () => {
    exigirErro(
      () => real.buscarTipoDfePorTipo(1, '2026-06-01'),
      'TipoDfeNaoEncontradoException',
      'Tipo de documento fiscal (tpDoc) de código 1 não encontrado ou fora de vigência na data 2026-06-01',
    );
    exigirErro(
      () => real.buscarTipoDfePorTipo(55, '2025-12-31'),
      'TipoDfeNaoEncontradoException',
      'Tipo de documento fiscal (tpDoc) de código 55 não encontrado ou fora de vigência na data 2025-12-31',
    );
  });

  test('sigla fora do enumerado lança SiglaDFeNaoEncontradaException', async () => {
    const linhas = arquivosReais['tipo_dfe.json'].linhas.map((l) => (l[1] === 55 ? [l[0], 55, 'XYZ', ...l.slice(3)] : l));
    const repositorio = await repositorioCom({ tipo_dfe: linhas });
    exigirErro(
      () => repositorio.buscarTipoDfePorTipo(55, '2026-06-01'),
      'SiglaDFeNaoEncontradaException',
      'Sigla DFe inválida: XYZ',
    );
  });

  test('vínculos da classificação com tipos de documento na data', () => {
    const vinculos = real.buscarVinculosComTipoDfe(1, '2026-06-01');
    assert.ok(vinculos.length > 0);
    assert.ok(vinculos.every((v) => v.classificacaoId === 1));
    assert.deepEqual(real.buscarVinculosComTipoDfe(1, '2025-12-31'), []);
  });
});

describe('NCM e NBS', () => {
  test('existência com vigência inclusiva no fim (NCM 59039000 vai até 2026-01-31)', () => {
    assert.equal(real.existeNcm('59039000', '2026-01-31'), true);
    assert.equal(real.existeNcm('59039000', '2026-02-01'), false);
    assert.equal(real.existeNcm('59039000', '2022-03-31'), false);
    assert.equal(real.existeNcm('59039000', '2022-04-01'), true);
  });

  test('igualdade exata do código, sem normalização', () => {
    assert.equal(real.existeNcm('0101', '2026-06-01'), true);
    assert.equal(real.existeNcm('01012', '2026-06-01'), true);
    assert.equal(real.existeNcm('0101.21.00', '2026-06-01'), false);
    assert.equal(real.existeNcm(' 0101', '2026-06-01'), false);
    assert.equal(real.existeNbs('122012000', '2026-06-01'), true);
    assert.equal(real.existeNbs('122012001', '2026-06-01'), false);
    assert.equal(real.existeNbs('122012000', '2025-12-31'), false);
  });

  test('descrição do prefixo, sem espaços do fim nem hifens do começo', () => {
    assert.equal(real.buscarDescricaoNcm('01012100', 4, '2026-06-01'), 'Cavalos, asininos e muares, vivos.');
    assert.equal(real.buscarDescricaoNcm('01012100', 5, '2026-06-01'), 'Cavalos:');
    assert.equal(real.buscarDescricaoNcm('01012100', 3, '2026-06-01'), null);
    assert.equal(real.buscarDescricaoNcm('01012100', 4, '2021-01-01'), null);
  });

  test('listas de NCM de 8 dígitos e de NBS de 9 dígitos vigentes, ordenadas por código', () => {
    const ncms = real.listarNcmsVigentes('2026-06-01');
    assert.equal(ncms.length, 10515);
    assert.deepEqual(ncms[0], { codigo: '01012100', descricao: '-- Reprodutores de raça pura' });
    assert.equal(real.listarNcmsVigentes('2026-01-31').length, 10507);
    assert.ok(ncms.every(({ codigo }, i) => codigo.length === 8 && (i === 0 || ncms[i - 1].codigo < codigo)));
    const nbs = real.listarNbsVigentes('2026-06-01');
    assert.equal(nbs.length, 920);
    assert.ok(nbs.every(({ codigo }, i) => codigo.length === 9 && (i === 0 || nbs[i - 1].codigo < codigo)));
    assert.deepEqual(real.listarNbsVigentes('2025-12-31'), []);
  });
});

describe('aplicabilidade de NCM à classificação', () => {
  const CST = 'CBS e IBS';

  describe('conjunto real (classificação 14, código 200003)', () => {
    const validar = (ncm) => real.validarNcmAplicavel(ncm, 14, '200003', '2026-06-01', CST);

    test('NCM coberto por vínculo sem exceção é aceito', () => {
      assert.equal(validar('02071100'), true);
      assert.equal(validar('10063000'), true);
    });

    test('NCM fora do anexo é rejeitado', () => {
      exigirErro(
        () => validar('12345678'),
        'NcmNaoVinculadaException',
        'NCM de código 12345678 não vinculada à Classificação Tributária de código 200003 (CBS e IBS)',
      );
    });

    test('NCM com exceção vigente que o alcança é rejeitado', () => {
      assert.equal(real.temNcmAplicavel('02074300', 14, '2026-06-01'), true);
      assert.equal(real.temExcecaoNcmAplicavel('02074300', 14, '2026-06-01'), true);
      assert.equal(real.temNcmAplicavelSemExcecao('02074300', 14, '2026-06-01'), false);
      assert.throws(() => validar('02074300'), (erro) => erro.excecao === 'NcmNaoVinculadaException');
    });

    test('classificação com anexo exige NCM completo', () => {
      for (const ncm of ['0207', '', null]) {
        exigirErro(() => validar(ncm), 'NcmCompletoNaoInformadoException', 'NCM completo não informado');
      }
    });

    test('classificação sem anexo aceita qualquer NCM, completo ou não', () => {
      assert.equal(real.classificacaoTemNcmAplicavel(1, '2026-06-01'), false);
      assert.equal(real.validarNcmAplicavel('12345678', 1, '000001', '2026-06-01', CST), true);
      assert.equal(real.validarNcmAplicavel('12', 1, '000001', '2026-06-01', CST), true);
      assert.equal(real.validarNcmAplicavel(null, 1, '000001', '2026-06-01', CST), true);
    });

    test('exceção de um dia só (07108000, até 2026-01-01) deixa de valer no dia seguinte', () => {
      const excecao = dadosReais.tabelas.excecao_ncm_aplicavel.find((e) => e.ncm === '07108000');
      const vinculo = dadosReais.tabelas.ncm_aplicavel.find((v) => v.id === excecao.ncmAplicavelId);
      const quando = (data) => real.temExcecaoNcmAplicavel('07108000', vinculo.classificacaoId, data);
      assert.equal(quando('2026-01-01'), true);
      assert.equal(quando('2026-01-02'), false);
    });
  });

  describe('tabela-verdade dos predicados A, E e S', () => {
    const CLASSIFICACAO = 9000;
    const NCM = '88021100';
    const DATA = '2027-06-01';
    const vigente = ['2026-01-01', null];
    const encerrado = ['2026-01-01', '2026-12-31'];

    async function com(vinculos, excecoes) {
      const ncmAplicavel = [[1, '55', CLASSIFICACAO, 1, ...vigente], ...vinculos.map((v, i) => [100 + i, ...v])];
      const excecaoNcm = excecoes.map((e, i) => [200 + i, ...e]);
      return repositorioCom({ ncm_aplicavel: ncmAplicavel, excecao_ncm_aplicavel: excecaoNcm });
    }
    const resultado = (repositorio) => {
      const { temNcmAplicavel: a, temExcecaoNcmAplicavel: e, temNcmAplicavelSemExcecao: s } = repositorio;
      const aceito = (() => {
        try {
          return repositorio.validarNcmAplicavel(NCM, CLASSIFICACAO, '999999', DATA, CST);
        } catch {
          return false;
        }
      })();
      return [a(NCM, CLASSIFICACAO, DATA), e(NCM, CLASSIFICACAO, DATA), s(NCM, CLASSIFICACAO, DATA), aceito];
    };
    // vínculo: [NCM do vínculo, classificação, anexo, início, fim]; exceção: [NCM, id do vínculo, início, fim]
    const vinculo = (codigo, vigencia = vigente) => [codigo, CLASSIFICACAO, 1, ...vigencia];

    test('A0 E0 S0: NCM fora do anexo é rejeitado', async () => {
      assert.deepEqual(resultado(await com([vinculo('9999')], [])), [false, false, false, false]);
    });

    test('A0 E1 S0: vínculo encerrado com exceção vigente continua rejeitado', async () => {
      const repositorio = await com([vinculo('8802', encerrado)], [[NCM, 100, ...vigente]]);
      assert.deepEqual(resultado(repositorio), [false, true, false, false]);
    });

    test('A1 E0 S0: exceções vigentes que não cobrem o NCM são aceitas', async () => {
      const repositorio = await com([vinculo('8802')], [['88026000', 100, ...vigente]]);
      assert.deepEqual(resultado(repositorio), [true, false, false, true]);
    });

    test('A1 E0 S1: vínculo sem exceções é aceito', async () => {
      assert.deepEqual(resultado(await com([vinculo('8802')], [])), [true, false, true, true]);
    });

    test('A1 E1 S0: NCM excepcionado é rejeitado', async () => {
      const repositorio = await com([vinculo('8802')], [[NCM, 100, ...vigente]]);
      assert.deepEqual(resultado(repositorio), [true, true, false, false]);
    });

    test('A1 E1 S1: outro vínculo livre de exceções cobre o NCM e o aceita', async () => {
      const repositorio = await com([vinculo('8802'), vinculo('88021')], [[NCM, 100, ...vigente]]);
      assert.deepEqual(resultado(repositorio), [true, true, true, true]);
    });

    test('S é satisfeito por uma segunda exceção do mesmo vínculo que esteja fora da vigência', async () => {
      const repositorio = await com(
        [vinculo('8802')],
        [
          [NCM, 100, ...vigente],
          ['88026000', 100, ...encerrado],
        ],
      );
      assert.deepEqual(resultado(repositorio), [true, true, true, true]);
    });

    test('exceção vigente de outro código torna o vínculo não elegível para S, sem cobrir o NCM', async () => {
      const repositorio = await com([vinculo('8802')], [['88026000', 100, ...vigente]]);
      assert.equal(repositorio.temNcmAplicavelSemExcecao(NCM, CLASSIFICACAO, DATA), false);
    });

    test('limites de vigência do vínculo', async () => {
      const repositorio = await com([vinculo('8802', ['2027-06-01', '2027-06-30'])], []);
      assert.equal(repositorio.temNcmAplicavel(NCM, CLASSIFICACAO, '2027-05-31'), false);
      assert.equal(repositorio.temNcmAplicavel(NCM, CLASSIFICACAO, '2027-06-01'), true);
      assert.equal(repositorio.temNcmAplicavel(NCM, CLASSIFICACAO, '2027-06-30'), true);
      assert.equal(repositorio.temNcmAplicavel(NCM, CLASSIFICACAO, '2027-07-01'), false);
    });
  });
});

describe('aplicabilidade de NBS à classificação', () => {
  const CST = 'CBS e IBS';

  test('classificação 39 (200028): NBS do anexo aceita e fora do anexo rejeitada', () => {
    assert.equal(real.validarNbsAplicavel('122012000', 39, '200028', '2026-06-01', CST), true);
    exigirErro(
      () => real.validarNbsAplicavel('101011000', 39, '200028', '2026-06-01', CST),
      'NbsNaoVinculadaException',
      'NBS de código 101011000 não vinculada à Classificação Tributária de código 200028 (CBS e IBS)',
    );
  });

  test('classificação com anexo exige NBS completa', () => {
    exigirErro(
      () => real.validarNbsAplicavel('12201', 39, '200028', '2026-06-01', CST),
      'NbsCompletoNaoInformadoException',
      'NBS completo não informado',
    );
  });

  test('classificação sem anexo aceita qualquer NBS', () => {
    assert.equal(real.validarNbsAplicavel('999999999', 1, '000001', '2026-06-01', CST), true);
  });

  test('a tabela de exceções de NBS está vazia: crítica reduz-se a "rejeita quando não A"', () => {
    assert.equal(real.temExcecaoNbsAplicavel('122012000', 39, '2026-06-01'), false);
    assert.equal(real.temNbsAplicavelSemExcecao('122012000', 39, '2026-06-01'), true);
  });

  test('listagens de dados abertos', () => {
    const lista = real.listarNbsAplicaveisPorClassificacao(39, '2026-06-01');
    assert.ok(lista.some(({ codigo }) => codigo === '122012000'));
    assert.ok(lista.every(({ codigo }, i) => codigo.length === 9 && (i === 0 || lista[i - 1].codigo < codigo)));
    assert.deepEqual(real.listarCodigosClassificacoesVinculadasPorNbs('122012000', '2026-06-01'), ['200028']);
    assert.deepEqual(real.listarCodigosClassificacoesVinculadasPorNbs('122011', '2026-06-01'), ['200028']);
    assert.deepEqual(real.listarCodigosClassificacoesVinculadasPorNbs('122012', '2026-06-01'), [], 'não usa prefixo');
    assert.equal(real.existeVinculoNbsParaClassificacao(39), true);
    assert.equal(real.existeVinculoNbsParaClassificacao(1), false);
  });
});

describe('UF e município', () => {
  test('código da UF pela sigla, sem diferença de caixa', () => {
    assert.equal(real.buscarCodigoUf('SP'), 35);
    assert.equal(real.buscarCodigoUf('sp'), 35);
    assert.equal(real.listarUfs().length, 28);
  });

  test('UF inexistente lança a exceção', () => {
    exigirErro(() => real.buscarCodigoUf('ZZ'), 'UfNaoEncontradaException', 'UF de sigla ZZ não encontrada');
    exigirErro(() => real.validarUf(null), 'UfNaoEncontradaException', 'UF de sigla null não encontrada');
    assert.doesNotThrow(() => real.validarUf('rj'));
  });

  test('município: existência, UF e pertencimento', () => {
    assert.equal(real.buscarUfPorMunicipio(3550308), 'SP');
    assert.doesNotThrow(() => real.validarMunicipio(3550308, 'SP'));
    assert.doesNotThrow(() => real.validarMunicipio(3550308, 'sp'));
    exigirErro(
      () => real.validarMunicipio(3550308, 'RJ'),
      'MunicipioNaoPertencenteException',
      'Município de código 3550308 não pertence à UF de sigla RJ',
    );
    exigirErro(
      () => real.validarMunicipio(1, 'SP'),
      'MunicipioNaoEncontradoException',
      'Município de código 1 não encontrado',
    );
    exigirErro(
      () => real.buscarUfPorMunicipio(1),
      'MunicipioNaoEncontradoException',
      'Município de código 1 não encontrado',
    );
  });

  test('sem sigla de UF a comparação é indefinida e o município existente é aceito', () => {
    assert.doesNotThrow(() => real.validarMunicipio(3550308, null));
  });

  test('listagem por UF e existência', () => {
    assert.equal(real.listarMunicipiosPorUf('df').length, 1);
    assert.equal(real.existeMunicipio(5300108, 'DF'), true);
    assert.equal(real.existeMunicipio(5300108, 'GO'), false);
    assert.deepEqual(real.listarMunicipiosPorUf('ZZ'), []);
  });
});

describe('versão da base de dados', () => {
  test('a última versão é a de maior id', () => {
    const versao = real.buscarUltimaVersaoDaBase();
    assert.equal(versao.id, 59);
    assert.equal(versao.versaoBaseDado, 'V0059');
  });

  test('tabela vazia lança IllegalStateException', async () => {
    const repositorio = await repositorioCom({ versao_base_dado: [] });
    exigirErro(
      () => repositorio.buscarUltimaVersaoDaBase(),
      'IllegalStateException',
      'Nenhuma versão de base de dados encontrada',
    );
  });
});

describe('classificações de serviço sem vínculo de NBS', () => {
  test('lista os códigos vigentes cuja nomenclatura menciona NBS e que não têm vínculo vigente', () => {
    const codigos = real.listarCodigosClassificacoesServicoSemVinculoNbs('2026-06-01');
    assert.ok(codigos.length > 0);
    assert.ok(!codigos.includes('200028'), 'a classificação 39 tem vínculo de NBS');
  });
});
