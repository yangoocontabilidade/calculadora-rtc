import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal } from '../../src/numerico/index.js';
import { ErroDominio } from '../../src/erros/index.js';
import { TRIBUTOS, calcularCbsIbs, deduzirDiferimento } from '../../src/calculo/index.js';
import { carregarRepositorio } from './auxiliares/item-do-corpus.js';
import { contextoCbs, d, item, repositorioDoCenario, texto } from './auxiliares/cenarios.js';

const calcular = async (cenario, contexto = {}) => {
  const dados = await repositorioDoCenario(cenario);
  return calcularCbsIbs(contextoCbs(dados, contexto));
};

describe('tributação integral com alíquota nominal (DM-02)', () => {
  // Item CST 000 em 2027, base 12.50 e CBS nominal 1.0000:
  //   aliquota = 1.0000 / 100 = 0.01000000; aliquotaEfetiva = 0.01 * (1 - 0) * (1 - 0 / 100) = 0.01000000
  //   baseCalculo = 12.50 - 0 + 0 = 12.50000000; tributoCalculado = 12.5 * 0.01 = 0.12500000
  test('apura a alíquota, a base e o tributo com a escala do original', async () => {
    const dados = await carregarRepositorio();
    const itemDm02 = item({ baseCalculo: d('12.50'), aliquotasNominais: { cbs: d('1.0000') } });
    const classificacao = dados.buscarClassificacaoTributariaCbsIbs('000001', '2027-01-01');
    const resultado = calcularCbsIbs({
      ...contextoCbs(dados),
      data: '2027-01-01',
      item: itemDm02,
      tratamentoClassificacao: dados.buscarTratamentoClassificacao(classificacao.id, '2027-01-01'),
    });
    const { saida } = resultado;
    assert.equal(texto(saida.aliquota), '1.000000'); // 0.01000000 com a vírgula deslocada
    assert.equal(texto(saida.baseCalculo), '12.50000000');
    assert.equal(texto(saida.tributoCalculado), '0.12500000');
    assert.equal(texto(saida.tributoDevido), '0.12500000');
    assert.equal(saida.grupoReducao, null);
    assert.equal(saida.compraGovernamental, null);
    assert.equal(saida.tributacaoRegular, null);
    assert.equal(saida.grupoDiferimento, null);
    assert.deepEqual(saida.grupoMonofasia, {
      tributoMonofasico: null,
      tributoSujeitoRetencao: null,
      tributoRetido: null,
      tributoDiferido: null,
    });
    assert.equal(saida.memoriaCalculo, null);
  });
});

describe('percentual de redução', () => {
  // Classificação 011002 em 2026, base 200, CBS padrão 0.9:
  //   aliquota 0.00900000; reducao 60 / 100 = 0.60000000
  //   aliquotaEfetiva = 0.009 * 0.4 * 1 = 0.00360000; tributo = 200 * 0.0036 = 0.72000000
  test('aplica a redução na alíquota efetiva e apresenta o grupo de redução', async () => {
    const dados = await carregarRepositorio();
    const classificacao = dados.buscarClassificacaoTributariaCbsIbs('011002', '2026-01-01');
    const { saida } = calcularCbsIbs({
      ...contextoCbs(dados),
      tratamentoClassificacao: dados.buscarTratamentoClassificacao(classificacao.id, '2026-01-01'),
    });
    assert.equal(texto(saida.tributoDevido), '0.72000000');
    assert.equal(texto(saida.aliquota), '0.900000');
    assert.equal(texto(saida.grupoReducao.pRedAliq), '60.000000');
    assert.equal(texto(saida.grupoReducao.pAliqEfet), '0.360000');
  });

  test('sem o indicador de grupo de redução da situação o grupo não é gerado', async () => {
    const dados = await repositorioDoCenario({
      tratamento: { inPossuiPercentualReducao: true },
      classificacao: { inGrupoReducao: false },
      extras: { buscarPercentualReducao: () => d('60') },
    });
    assert.equal(calcularCbsIbs(contextoCbs(dados)).saida.grupoReducao, null);
  });

  test('a tributação regular só tem o grupo de redução se houver ente governamental', async () => {
    const extras = { buscarPercentualReducao: () => d('60') };
    const cenario = { tratamento: { inPossuiPercentualReducao: true }, classificacao: { inGrupoReducao: true }, extras };
    const dados = await repositorioDoCenario(cenario);
    const regular = { temTributacaoRegular: true, item: item({ tributacaoRegular: { cst: '000', cClassTrib: '000001' } }), dados };
    assert.equal(calcularCbsIbs(contextoCbs(dados, regular)).saida.grupoReducao, null);
    const comEnte = calcularCbsIbs(contextoCbs(dados, { ...regular, tpEnteGov: 'MUNICIPIO' }));
    assert.equal(texto(comEnte.saida.grupoReducao.pRedAliq), '60.000000');
  });
});

describe('alíquota', () => {
  test('a alíquota nominal prevalece sobre uma expressão fixa que não usa a variável aliquota', async () => {
    // A expressão "0" do tratamento de suspensão seria avaliada como zero; a nominal 8.4 vira 0.08400000.
    const { saida } = await calcular(
      { tratamento: { expressaoAliquota: '0' } },
      { item: item({ aliquotasNominais: { cbs: d('8.4') } }) },
    );
    assert.equal(texto(saida.aliquota), '8.400000');
    assert.equal(texto(saida.tributoCalculado), '16.80000000'); // 200 * 0.084
  });

  test('sem alíquota nominal a expressão fixa é avaliada', async () => {
    const { saida } = await calcular({ tratamento: { expressaoAliquota: '0' } });
    assert.equal(texto(saida.aliquota), '0.000000');
    assert.equal(texto(saida.tributoCalculado), '0E-8');
  });

  test('a expressão que usa aliquota é avaliada mesmo com alíquota nominal', async () => {
    // aliquota * 2 = 0.084 * 2 = 0.16800000
    const { saida } = await calcular(
      { tratamento: { expressaoAliquota: 'aliquota*2' } },
      { item: item({ aliquotasNominais: { cbs: d('8.4') } }) },
    );
    assert.equal(texto(saida.aliquota), '16.800000');
  });

  test('aliquotaEfetiva não conta como uso da variável aliquota', async () => {
    const { saida } = await calcular(
      { tratamento: { expressaoAliquota: 'aliquotaPadraoOuReferencia+1' } },
      { item: item({ aliquotasNominais: { cbs: d('8.4') } }) },
    );
    assert.equal(texto(saida.aliquota), '8.400000');
  });

  test('expressão de alíquota em branco deixa a alíquota nula, valendo zero nas etapas seguintes', async () => {
    const { saida } = await calcular({ tratamento: { expressaoAliquota: '  ' } });
    assert.equal(saida.aliquota, null);
    assert.equal(texto(saida.tributoCalculado), '0E-8');
  });

  test('expressão de alíquota efetiva em branco deixa a alíquota efetiva nula, valendo zero', async () => {
    const { saida } = await calcular({ tratamento: { expressaoAliquotaEfetiva: '' } });
    assert.equal(texto(saida.tributoCalculado), '0E-8');
  });

  test('o estágio da alíquota não vê variáveis dos estágios seguintes', async () => {
    await assert.rejects(calcular({ tratamento: { expressaoAliquota: 'baseCalculoInformada' } }), /Variável não definida: baseCalculoInformada/);
  });

  test('pRedutorCompraGov só existe no estágio da alíquota efetiva', async () => {
    await assert.rejects(
      calcular({ tratamento: { expressaoBaseCalculo: 'baseCalculoInformada*pRedutorCompraGov' } }),
      /Variável não definida: pRedutorCompraGov/,
    );
  });
});

describe('base de cálculo', () => {
  test('base negativa é recusada com o valor apurado', async () => {
    // base 10 - imposto informado 15 + imposto calculado 0 = -5
    await assert.rejects(
      calcular({}, { item: item({ baseCalculo: d('10'), impostoSeletivo: { impostoInformado: d('15') } }) }),
      { excecao: 'ErroGenericoValidacaoException', message: 'A base de cálculo de CBS e IBS resultante é negativa (-5.00000000)' },
    );
  });

  test('soma o imposto seletivo calculado e subtrai o informado', async () => {
    // 200 - 12 + 24.44 = 212.44; tributo = 212.44 * 0.009 = 1.91196
    const { saida } = await calcular(
      {},
      {
        item: item({ impostoSeletivo: { impostoInformado: d('12') } }),
        impostoSeletivoCalculado: d('24.44'),
      },
    );
    assert.equal(texto(saida.baseCalculo), '212.44000000');
    assert.equal(texto(saida.tributoCalculado), '1.91196000');
  });

  test('imposto informado ausente vale zero quando o grupo existe', async () => {
    const { saida } = await calcular({}, { item: item({ impostoSeletivo: { impostoInformado: null } }), impostoSeletivoCalculado: d('10') });
    assert.equal(texto(saida.baseCalculo), '210.00000000');
  });

  test('expressão da base vazia ou ausente é erro de expressão (CAL-008)', async () => {
    await assert.rejects(calcular({ tratamento: { expressaoBaseCalculo: '' } }), { excecao: 'ErroAvaliadorExpressaoAritmeticaException' });
    await assert.rejects(calcular({ tratamento: { expressaoBaseCalculo: null } }), { excecao: 'ErroAvaliadorExpressaoAritmeticaException' });
  });

  test('expressão do tributo calculado vazia é erro de expressão (CAL-008)', async () => {
    await assert.rejects(calcular({ tratamento: { expressaoTributoCalculado: ' ' } }), { excecao: 'ErroAvaliadorExpressaoAritmeticaException' });
  });
});

describe('tributo devido', () => {
  test('sem expressão o tributo devido fica nulo', async () => {
    const { saida } = await calcular({ tratamento: { expressaoTributoDevido: '' } });
    assert.equal(saida.tributoDevido, null);
    assert.equal(texto(saida.tributoCalculado), '1.80000000'); // 200 * 0.009
  });

  test('usa o tributo calculado do estágio anterior', async () => {
    const { saida } = await calcular({ tratamento: { expressaoTributoDevido: 'tributoCalculado/2' } });
    assert.equal(texto(saida.tributoDevido), '0.90000000');
  });
});

describe('diferimento', () => {
  // Tributo calculado de 0.12500000: base 12.50 e alíquota nominal de 1%.
  const cenarioDeDiferimento = (percentual) => ({
    tratamento: {
      expressaoPercentualDiferimento: percentual,
      expressaoValorDiferimento: 'tributoCalculado*percentualDiferimento',
    },
  });
  const contexto = { item: item({ baseCalculo: d('12.50'), aliquotasNominais: { cbs: d('1') } }) };

  test('percentual 0.25: o devido é o calculado menos o diferido, uma única vez', async () => {
    // vDif = 0.125 * 0.25 = 0.03125; devido = 0.125 - 0.03125 = 0.09375
    const { saida } = await calcular(cenarioDeDiferimento('0.25'), contexto);
    assert.equal(texto(saida.tributoCalculado), '0.12500000');
    assert.equal(texto(saida.tributoDevido), '0.09375000');
    assert.equal(texto(saida.grupoDiferimento.vDif), '0.03125000');
    assert.equal(texto(saida.grupoDiferimento.pDif), '25.000000'); // 0.25000000 com a vírgula deslocada
  });

  test('percentual 0.50: metade do tributo fica diferida', async () => {
    const { saida } = await calcular(cenarioDeDiferimento('0.50'), contexto);
    assert.equal(texto(saida.tributoCalculado), '0.12500000');
    assert.equal(texto(saida.tributoDevido), '0.06250000');
  });

  test('percentual 0.75: um quarto do tributo permanece devido', async () => {
    const { saida } = await calcular(cenarioDeDiferimento('0.75'), contexto);
    assert.equal(texto(saida.tributoDevido), '0.03125000');
  });

  test('percentual 1.00: o tributo inteiro fica diferido', async () => {
    const { saida } = await calcular(cenarioDeDiferimento('1.00'), contexto);
    assert.equal(texto(saida.tributoCalculado), '0.12500000');
    assert.equal(texto(saida.tributoDevido), '0E-8');
    assert.equal(texto(saida.grupoDiferimento.vDif), '0.12500000');
    assert.equal(texto(saida.grupoDiferimento.pDif), '100.000000');
  });

  test('valor diferido maior que o calculado: o devido é limitado a zero', () => {
    const resultado = deduzirDiferimento(d('0.12500000'), d('0.20000000'));
    assert.equal(texto(resultado.tributoCalculado), '0.12500000');
    assert.equal(texto(resultado.tributoDevido), '0');
  });

  test('só uma das expressões preenchida: não há diferimento', async () => {
    const { saida } = await calcular({ tratamento: { expressaoPercentualDiferimento: '0.5', expressaoValorDiferimento: ' ' } });
    assert.equal(saida.grupoDiferimento, null);
    assert.equal(texto(saida.tributoDevido), '1.80000000');
  });

  test('o estágio do percentual não vê percentualDiferimento nem as variáveis da monofasia', async () => {
    await assert.rejects(calcular({ tratamento: { expressaoPercentualDiferimento: 'percentualDiferimento', expressaoValorDiferimento: '1' } }), /Variável não definida: percentualDiferimento/);
    await assert.rejects(calcular({ tratamento: { expressaoPercentualDiferimento: 'pBio', expressaoValorDiferimento: '1' } }), /Variável não definida: pBio/);
  });

  test('a função isolada não altera o tributo calculado', () => {
    const resultado = deduzirDiferimento(d('0.12500000'), d('0.09375000'));
    assert.equal(texto(resultado.tributoCalculado), '0.12500000');
    assert.equal(texto(resultado.tributoDevido), '0.03125000');
  });
});

describe('situação sem grupo de IBS e CBS', () => {
  test('devolve nulo depois de avaliar todas as expressões', async () => {
    const resultado = await calcular({ situacao: { indGibscbs: false } });
    assert.equal(resultado, null);
  });

  test('uma expressão inválida ainda falha antes de devolver nulo', async () => {
    await assert.rejects(calcular({ situacao: { indGibscbs: false }, tratamento: { expressaoBaseCalculo: 'x+1' } }), /Variável não definida/);
  });
});

describe('funcionalidade não implementada', () => {
  test('tratamento com ajuste lança o erro do catálogo com o código da classificação', async () => {
    await assert.rejects(
      calcular({ tratamento: { inPossuiAjuste: true }, classificacao: { codigo: '620001' } }),
      (erro) =>
        erro instanceof ErroDominio &&
        erro.excecao === 'ErroFaltaImplementacaoException' &&
        erro.message.startsWith('A classificação tributária 620001 ainda não possui tratamento tributário implementado'),
    );
  });
});

describe('tributação regular (suspensão)', () => {
  // Suspensão com tributação regular 000001: base 200 e CBS padrão 0.9
  //   regular: aliquotaEfetiva = 0.009 * (1 - 0) = 0.00900000; tributo = 200 * 0.009 = 1.80000000
  //   o grupo principal fica zerado
  test('zera o grupo principal e apresenta a tributação regular', async () => {
    const dados = await repositorioDoCenario({ tratamento: { inPossuiPercentualReducao: true }, extras: { buscarPercentualReducao: () => d('0') } });
    const { saida } = calcularCbsIbs(
      contextoCbs(dados, {
        temTributacaoRegular: true,
        item: item({ cst: '550', cClassTrib: '550001', tributacaoRegular: { cst: '000', cClassTrib: '000001' } }),
      }),
    );
    assert.equal(texto(saida.tributoCalculado), '0');
    assert.equal(texto(saida.tributoDevido), '0');
    assert.equal(texto(saida.aliquota), '0');
    assert.equal(texto(saida.baseCalculo), '200.00000000');
    assert.deepEqual(
      { cst: saida.tributacaoRegular.cst, cClassTrib: saida.tributacaoRegular.cClassTrib },
      { cst: '000', cClassTrib: '000001' },
    );
    assert.equal(texto(saida.tributacaoRegular.aliquotaEfetiva), '0.900000');
    assert.equal(texto(saida.tributacaoRegular.tributoDevido), '1.80000000');
    assert.equal(texto(saida.tributacaoRegular.baseCalculo), '200.00000000');
  });

  test('o percentual de redução reduz a alíquota efetiva da tributação regular', async () => {
    // 0.009 * (1 - 0.60000000) = 0.00360000; tributo = 200 * 0.0036 = 0.72000000
    const dados = await repositorioDoCenario({
      tratamento: { inPossuiPercentualReducao: true },
      extras: { buscarPercentualReducao: () => d('60') },
    });
    const { saida } = calcularCbsIbs(
      contextoCbs(dados, { temTributacaoRegular: true, item: item({ tributacaoRegular: { cst: '000', cClassTrib: '000001' } }) }),
    );
    assert.equal(texto(saida.tributacaoRegular.aliquotaEfetiva), '0.360000');
    assert.equal(texto(saida.tributacaoRegular.tributoDevido), '0.72000000');
  });
});

describe('compra governamental', () => {
  // pRedutor 50 em 2026: aliquotaEfetiva = 0.009 * (1 - 0) * (1 - 50 / 100) = 0.00450000; tributo = 200 * 0.0045 = 0.9
  test('apresenta a alíquota efetiva em percentagem e o tributo devido do tributo calculado', async () => {
    const { saida } = await calcular({}, { tpEnteGov: 'ESTADO', pRedutorCompraGov: d('50') });
    assert.deepEqual(
      Object.fromEntries(Object.entries(saida.compraGovernamental).map(([chave, valor]) => [chave, texto(valor)])),
      {
        pAliqIBSUF: '0',
        vTribIBSUF: '0',
        pAliqIBSMun: '0',
        vTribIBSMun: '0',
        pAliqCBS: '0.450000',
        vTribCBS: '0.90000000',
      },
    );
  });

  test('IBS estadual e municipal preenchem os campos do próprio ente', async () => {
    const dados = await repositorioDoCenario({ extras: { buscarAliquotaPadrao: () => ({ valorAplicavel: d('0.1') }) } });
    const estadual = calcularCbsIbs(contextoCbs(dados, { tributo: TRIBUTOS.IBS_ESTADUAL, codigoUf: 43, tpEnteGov: 'ESTADO' }));
    assert.equal(texto(estadual.saida.compraGovernamental.pAliqIBSUF), '0.100000');
    assert.equal(texto(estadual.saida.compraGovernamental.vTribIBSUF), '0.20000000');
    assert.equal(texto(estadual.saida.compraGovernamental.pAliqCBS), '0');
    const municipal = calcularCbsIbs(contextoCbs(dados, { tributo: TRIBUTOS.IBS_MUNICIPAL, codigoMunicipio: 1, tpEnteGov: 'ESTADO' }));
    assert.equal(texto(municipal.saida.compraGovernamental.pAliqIBSMun), '0.100000');
    assert.equal(texto(municipal.saida.compraGovernamental.vTribIBSMun), '0.20000000');
  });

  test('sem ente governamental o grupo não existe', async () => {
    const { saida } = await calcular({});
    assert.equal(saida.compraGovernamental, null);
  });
});

describe('monofasia setorial', () => {
  // Parâmetros resolvidos na preparação do item: gasolina e EAC da Portaria MF 3.074/2026, mistura de 30%.
  const parametros = {
    aliquotaAdRemPrincipal: d('0.7925'),
    aliquotaAdRemSecundaria: d('0.1922'),
    percentualBiocombustivel: d('0.3'),
    variacaoPontoPercentual: d('5'),
    percentualDiferimento: d('1'),
    adValorem: null,
  };
  const monofasia = {
    tratamento: {
      inPossuiMonofasia: true,
      expressaoAliquota: 'aliquotaAdRemPrincipal',
      expressaoAliquotaEfetiva: 'aliquotaAdRemSecundaria',
      expressaoBaseCalculo: 'quantidade',
      expressaoTributoCalculado: 'quantidade*aliquotaAdRemPrincipal',
      expressaoTributoDevido: '(pBio/(1-pBio))*quantidade*aliquotaAdRemSecundaria',
    },
    classificacao: { tipoAliquota: 'Uniforme setorial', inGrupoMonofasiaPadrao: true },
  };
  const contexto = { item: item({ quantidade: d('10') }), monofasia: { cbs: parametros } };

  test('usa as alíquotas ad rem resolvidas e não divide a alíquota por 100', async () => {
    // aliquota = 0.7925; base = 10; tributoCalculado = 10 * 0.7925 = 7.92500000
    // devido = (0.3 / 0.7) * 10 * 0.1922 = 0.82371429
    const { saida } = await calcular(monofasia, contexto);
    assert.equal(texto(saida.aliquota), '0.7925');
    assert.equal(texto(saida.baseCalculo), '10');
    assert.equal(texto(saida.tributoCalculado), '7.92500000');
    assert.equal(texto(saida.tributoDevido), '0.82371429');
    assert.deepEqual(
      {
        quantidade: texto(saida.grupoMonofasia.tributoMonofasico.quantidade),
        aliquotaAdRem: texto(saida.grupoMonofasia.tributoMonofasico.aliquotaAdRem),
        valor: texto(saida.grupoMonofasia.tributoMonofasico.valor),
      },
      { quantidade: '10', aliquotaAdRem: '0.7925', valor: '7.92500000' },
    );
  });

  test('os grupos de retenção, retido e diferido usam a quantidade, as alíquotas e os valores', async () => {
    // quantidade retida = 10 * 0.3 / (1 - 0.3) = 4.28571429, sem arredondar o fator antes
    // quantidade do monofásico com retido = 10 * 5 / 100 = 0.50000000 com a ad rem secundária 0.1922
    // diferido = 7.925 - 0.82371429 = 7.10128571; percentual = 7.10128571 / 7.925 = 0.89606129
    const cenario = {
      ...monofasia,
      classificacao: {
        ...monofasia.classificacao,
        inGrupoMonofasiaReten: true,
        inGrupoMonofasiaRet: true,
        inGrupoMonofasiaDiferimento: true,
      },
    };
    const { saida } = await calcular(cenario, contexto);
    const grupo = saida.grupoMonofasia;
    assert.equal(texto(grupo.tributoMonofasico.quantidade), '0.50000000');
    assert.equal(texto(grupo.tributoMonofasico.aliquotaAdRem), '0.1922');
    assert.equal(texto(grupo.tributoSujeitoRetencao.quantidade), '4.28571429');
    assert.equal(texto(grupo.tributoSujeitoRetencao.aliquotaAdRem), '0.1922');
    assert.equal(texto(grupo.tributoSujeitoRetencao.valor), '0.82371429');
    assert.equal(texto(grupo.tributoRetido.quantidade), '10');
    assert.equal(texto(grupo.tributoRetido.aliquotaAdRem), '0.7925');
    assert.equal(texto(grupo.tributoDiferido.valorDiferimento), '7.10128571');
    assert.equal(texto(grupo.tributoDiferido.percentualDiferimento), '89.606129'); // 7.10128571 / 7.925 = 0.89606129
  });

  test('sem os parâmetros da monofasia o cálculo é recusado', async () => {
    await assert.rejects(calcular(monofasia, { item: item({ quantidade: d('10') }) }), { message: /Parâmetros da monofasia/ });
  });

  test('IBS sobre o valor da operação em 2027 e 2028: só na etapa monofásica', async () => {
    // 2027: 0,10% sobre o valor da operação de 6000 = 6.00000000
    const ibs = { ...parametros, aliquotaAdRemPrincipal: d('0'), aliquotaAdRemSecundaria: d('0'), adValorem: d('0.001') };
    const contextoIbs = { tributo: TRIBUTOS.IBS_ESTADUAL, codigoUf: 43, item: item({ quantidade: d('10'), baseCalculo: d('6000') }), monofasia: { ibsEstadual: ibs } };
    const { saida } = await calcular(monofasia, contextoIbs);
    assert.equal(texto(saida.grupoMonofasia.tributoMonofasico.valor), '6.00000000');
    assert.equal(texto(saida.grupoMonofasia.tributoMonofasico.aliquotaAdRem), '0');
    const retido = await calcular({ ...monofasia, classificacao: { ...monofasia.classificacao, inGrupoMonofasiaPadrao: false, inGrupoMonofasiaRet: true } }, contextoIbs);
    assert.equal(texto(retido.saida.grupoMonofasia.tributoRetido.valor), '0');
  });

  test('percentualDiferimento é 1.00000000 nos estágios até o tributo devido', async () => {
    const cenario = { ...monofasia, tratamento: { ...monofasia.tratamento, expressaoTributoDevido: 'quantidade*aliquotaAdRemPrincipal*(1-percentualDiferimento)' } };
    const { saida } = await calcular(cenario, contexto);
    assert.equal(texto(saida.tributoDevido), '0E-8'); // 10 * 0.7925 * (1 - 1)
  });
});

describe('dados brutos para a memória de cálculo', () => {
  test('acompanham o resultado com o tratamento, os valores intermediários e a quantidade', async () => {
    const { dadosDaMemoria } = await calcular({ tratamento: { descricao: 'Tributação integral' } }, { item: item({ unidade: 'KG' }) });
    assert.equal(dadosDaMemoria.tratamentoTributario.descricao, 'Tributação integral');
    assert.equal(dadosDaMemoria.unidade, 'KG');
    assert.equal(dadosDaMemoria.data, '2026-01-01');
    assert.equal(dadosDaMemoria.aliquotaDivididaPorCem, true);
    assert.equal(texto(dadosDaMemoria.resultados.baseCalculo), '200.00000000');
    assert.equal(dadosDaMemoria.resultados.valorDiferimento, null);
  });
});

test('o resultado usa Decimal sem formatação', async () => {
  const { saida } = await calcular({});
  assert.ok(saida.tributoDevido instanceof Decimal);
  assert.equal(saida.tributoDevido.escala, 8);
});
