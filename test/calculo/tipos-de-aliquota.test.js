import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal } from '../../src/numerico/index.js';
import { ErroDominio } from '../../src/erros/index.js';
import {
  CONSTANTES_DA_MONOFASIA,
  TIPOS_DE_ALIQUOTA,
  TRIBUTOS,
  obterTipoDeAliquota,
  selecionarAliquota,
} from '../../src/calculo/index.js';
import { carregarRepositorio } from './auxiliares/item-do-corpus.js';
import { d, item, texto } from './auxiliares/cenarios.js';

const dados = await carregarRepositorio();

function selecionar(sobrescritas) {
  return selecionarAliquota({
    tipoAliquota: TIPOS_DE_ALIQUOTA.PADRAO,
    tributo: TRIBUTOS.CBS,
    classificacao: { id: 7, codigo: '000001' },
    tratamento: { inPossuiMonofasia: false },
    aliquotaInformada: null,
    item: item(),
    codigoUf: null,
    codigoMunicipio: null,
    data: '2026-01-01',
    cst: null,
    cClassTrib: null,
    dados,
    ...sobrescritas,
  });
}

/** Repositório que só responde às consultas de alíquota ad valorem, com valores de cenário. */
function dadosComAdValorem({ servico = null, porClassificacao = null }) {
  return {
    buscarValorAdValoremServico: () => servico,
    buscarAliquotaAdValoremPorClassificacao: () => porClassificacao,
  };
}

describe('tipo de alíquota da classificação', () => {
  test('o código 510001 é fixado em "Padrão", qualquer que seja o tipo da tabela', () => {
    assert.equal(obterTipoDeAliquota({ codigo: '510001', tipoAliquota: 'Sem alíquota' }), 'Padrão');
    assert.equal(obterTipoDeAliquota({ codigo: '510001', tipoAliquota: null }), 'Padrão');
  });

  test('os demais códigos mantêm o tipo da tabela', () => {
    assert.equal(obterTipoDeAliquota({ codigo: '000001', tipoAliquota: 'Fixa' }), 'Fixa');
  });

  test('os seis textos de tipo são exatamente os dos dados', () => {
    assert.deepEqual(Object.values(TIPOS_DE_ALIQUOTA).sort(), [
      'Alíquotas Combinadas (Ad Valorem e Ad Rem)',
      'Fixa',
      'Padrão',
      'Sem alíquota',
      'Uniforme nacional (referência)',
      'Uniforme setorial',
    ]);
  });
});

describe('tipo Padrão', () => {
  // Em 2026 a referência é CBS 0.9, IBS estadual 0.1 e IBS municipal 0.0, sem padrão por local.
  test('sem alíquota informada busca a alíquota aplicável e divide por 100', () => {
    const selecao = selecionar({ tributo: TRIBUTOS.CBS });
    assert.equal(texto(selecao.valorAliquota), '0.00900000'); // 0.9 / 100
    assert.equal(selecao.aliquotaInformadaAplicada, false);
    assert.equal(selecao.aliquotaDivididaPorCem, true);
  });

  test('IBS estadual e municipal usam o código do tributo', () => {
    assert.equal(texto(selecionar({ tributo: TRIBUTOS.IBS_ESTADUAL, codigoUf: 43 }).valorAliquota), '0.00100000');
    assert.equal(texto(selecionar({ tributo: TRIBUTOS.IBS_MUNICIPAL, codigoMunicipio: 4314902 }).valorAliquota), '0E-8');
  });

  test('a alíquota nominal informada prevalece sobre a busca', () => {
    const selecao = selecionar({ aliquotaInformada: d('8.4') });
    assert.equal(texto(selecao.valorAliquota), '0.08400000'); // 8.4 / 100
    assert.equal(selecao.aliquotaInformadaAplicada, true);
    assert.equal(selecao.aliquotaDivididaPorCem, true);
  });

  test('uma alíquota nominal zero também prevalece', () => {
    const selecao = selecionar({ aliquotaInformada: d('0') });
    assert.equal(selecao.aliquotaInformadaAplicada, true);
    assert.equal(texto(selecao.valorAliquota), '0E-8');
  });

  test('sem monofasia, as variáveis da monofasia são nulas', () => {
    const { monofasia } = selecionar({});
    assert.deepEqual(Object.values(monofasia), [null, null, null, null, null]);
  });
});

describe('tipo Uniforme nacional (referência)', () => {
  test('busca a alíquota de referência do tributo e divide por 100', () => {
    const selecao = selecionar({ tipoAliquota: TIPOS_DE_ALIQUOTA.REFERENCIA });
    assert.equal(texto(selecao.valorAliquota), '0.00900000');
    assert.equal(selecao.aliquotaDivididaPorCem, true);
  });

  test('a alíquota nominal informada prevalece', () => {
    const selecao = selecionar({ tipoAliquota: TIPOS_DE_ALIQUOTA.REFERENCIA, aliquotaInformada: d('12.5') });
    assert.equal(texto(selecao.valorAliquota), '0.12500000');
    assert.equal(selecao.aliquotaInformadaAplicada, true);
  });
});

describe('tipo Uniforme setorial', () => {
  const tipoAliquota = TIPOS_DE_ALIQUOTA.UNIFORME_SETORIAL;

  test('prefere a alíquota de serviço pela NBS', () => {
    const selecao = selecionar({ tipoAliquota, dados: dadosComAdValorem({ servico: d('4.5'), porClassificacao: d('9') }) });
    assert.equal(texto(selecao.valorAliquota), '0.04500000');
    assert.equal(selecao.aliquotaDivididaPorCem, true);
  });

  test('sem alíquota por NBS usa a da classificação', () => {
    const selecao = selecionar({ tipoAliquota, dados: dadosComAdValorem({ porClassificacao: d('9') }) });
    assert.equal(texto(selecao.valorAliquota), '0.09000000');
  });

  test('sem nenhuma das duas, lança erro genérico de validação com a data', () => {
    assert.throws(
      () => selecionar({ tipoAliquota, dados: dadosComAdValorem({}) }),
      (erro) =>
        erro instanceof ErroDominio &&
        erro.excecao === 'ErroGenericoValidacaoException' &&
        erro.message === 'Alíquota uniforme setorial não encontrada em 2026-01-01',
    );
  });

  test('a alíquota nominal informada dispensa a busca', () => {
    const selecao = selecionar({ tipoAliquota, aliquotaInformada: d('3'), dados: dadosComAdValorem({}) });
    assert.equal(texto(selecao.valorAliquota), '0.03000000');
    assert.equal(selecao.aliquotaInformadaAplicada, true);
  });

  test('com monofasia usa as constantes do código e ignora a alíquota nominal', () => {
    const selecao = selecionar({ tipoAliquota, tratamento: { inPossuiMonofasia: true }, aliquotaInformada: d('3') });
    assert.equal(selecao.valorAliquota, null);
    assert.equal(selecao.aliquotaInformadaAplicada, false);
    assert.equal(selecao.aliquotaDivididaPorCem, false);
    assert.equal(texto(selecao.monofasia.aliquotaAdRemPrincipal), '0.7925');
    assert.equal(texto(selecao.monofasia.aliquotaAdRemSecundaria), '0.1922');
    assert.equal(texto(selecao.monofasia.variacaoPontoPercentual), '5');
    assert.equal(texto(selecao.monofasia.percentualBiocombustivel), '0.30000000'); // 30 / 100
    assert.equal(texto(selecao.monofasia.percentualDiferimento), '1.00000000'); // 100 / 100
  });

  test('as constantes da monofasia são as do código', () => {
    assert.equal(CONSTANTES_DA_MONOFASIA.percentualBiocombustivel.igual(30), true);
    assert.equal(CONSTANTES_DA_MONOFASIA.percentualDiferimento.igual(100), true);
  });
});

describe('tipo Fixa', () => {
  const tipoAliquota = TIPOS_DE_ALIQUOTA.FIXA;

  test('busca a alíquota da classificação e divide por 100', () => {
    const selecao = selecionar({ tipoAliquota, dados: dadosComAdValorem({ porClassificacao: d('2.08') }) });
    assert.equal(texto(selecao.valorAliquota), '0.02080000');
    assert.equal(selecao.aliquotaDivididaPorCem, true);
  });

  test('não encontrada, lança erro genérico de validação com a data', () => {
    assert.throws(
      () => selecionar({ tipoAliquota, dados: dadosComAdValorem({}) }),
      (erro) => erro.excecao === 'ErroGenericoValidacaoException' && erro.message === 'Alíquota fixa não encontrada em 2026-01-01',
    );
  });

  test('a alíquota nominal informada prevalece', () => {
    const selecao = selecionar({ tipoAliquota, aliquotaInformada: d('1.5'), dados: dadosComAdValorem({}) });
    assert.equal(texto(selecao.valorAliquota), '0.01500000');
  });
});

describe('tipo Sem alíquota', () => {
  const tipoAliquota = TIPOS_DE_ALIQUOTA.SEM_ALIQUOTA;

  test('sem alíquota informada vale zero e não é dividido por 100', () => {
    const selecao = selecionar({ tipoAliquota });
    assert.equal(texto(selecao.valorAliquota), '0');
    assert.equal(selecao.aliquotaDivididaPorCem, false);
    assert.equal(selecao.aliquotaInformadaAplicada, false);
  });

  test('com alíquota informada usa-a e passa a dividir por 100', () => {
    const selecao = selecionar({ tipoAliquota, aliquotaInformada: d('7') });
    assert.equal(texto(selecao.valorAliquota), '0.07000000');
    assert.equal(selecao.aliquotaDivididaPorCem, true);
    assert.equal(selecao.aliquotaInformadaAplicada, true);
  });
});

describe('tipo Alíquotas Combinadas', () => {
  test('não define alíquota, mesmo com alíquota informada', () => {
    const selecao = selecionar({ tipoAliquota: TIPOS_DE_ALIQUOTA.COMBINADAS, aliquotaInformada: d('9') });
    assert.equal(selecao.valorAliquota, null);
    assert.equal(selecao.aliquotaInformadaAplicada, false);
    assert.equal(selecao.aliquotaDivididaPorCem, false);
  });
});

describe('tipo desconhecido', () => {
  test('lança o erro do catálogo com tipo, cClassTrib e CST da tributação regular', () => {
    assert.throws(
      () => selecionar({ tipoAliquota: 'Misto', cst: '200', cClassTrib: '200002' }),
      (erro) =>
        erro instanceof ErroDominio &&
        erro.excecao === 'TipoAliquotaDesconhecidoException' &&
        erro.message === 'Tipo de alíquota (Misto) desconhecido para cClassTrib 200002 e CST 200',
    );
  });

  test('sem tributação regular, cClassTrib e CST aparecem como null', () => {
    assert.throws(() => selecionar({ tipoAliquota: 'padrão' }), /cClassTrib null e CST null/);
  });

  test('tipo ausente é falha técnica e não tipo desconhecido', () => {
    assert.throws(() => selecionar({ tipoAliquota: null }), TypeError);
  });
});

test('o valor buscado devolve Decimal na escala 8', () => {
  const selecao = selecionar({});
  assert.ok(selecao.valorAliquota instanceof Decimal);
  assert.equal(selecao.valorAliquota.escala, 8);
});
