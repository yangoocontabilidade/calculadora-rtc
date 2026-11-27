import { Decimal } from '../../../src/numerico/index.js';
import { TRIBUTOS } from '../../../src/calculo/index.js';
import { carregarRepositorio } from './item-do-corpus.js';

export const d = (texto) => Decimal.de(texto);

/** Tratamento de tributação integral, ponto de partida dos cenários com expressões próprias. */
const TRATAMENTO_INTEGRAL = Object.freeze({
  id: 900,
  descricao: 'Tratamento de teste',
  expressaoAliquota: 'aliquota',
  expressaoAliquotaEfetiva: 'aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)',
  expressaoBaseCalculo: 'baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado',
  expressaoTributoCalculado: 'baseCalculo*aliquotaEfetiva',
  expressaoTributoDevido: 'tributoCalculado',
  expressaoPercentualDiferimento: null,
  expressaoValorDiferimento: null,
  inPossuiPercentualReducao: false,
  inPossuiAjuste: false,
  inPossuiMonofasia: false,
});

const CLASSIFICACAO_PADRAO = Object.freeze({
  id: 900,
  codigo: '000001',
  tipoAliquota: 'Padrão',
  inGrupoMonofasiaPadrao: false,
  inGrupoMonofasiaReten: false,
  inGrupoMonofasiaRet: false,
  inGrupoMonofasiaDiferimento: false,
  inGrupoReducao: false,
});

export function item(sobrescritas = {}) {
  return {
    numero: 1,
    ncm: '24021000',
    nbs: null,
    cst: '000',
    cClassTrib: '000001',
    baseCalculo: d('200'),
    quantidade: d('1'),
    unidade: 'UN',
    impostoSeletivo: null,
    tributacaoRegular: null,
    aliquotasNominais: null,
    ...sobrescritas,
  };
}

/**
 * Repositório real com as consultas do tratamento, da classificação e da situação trocadas por
 * valores de cenário, para exercitar expressões e indicadores que os dados reais não combinam.
 */
export async function repositorioDoCenario({ tratamento = {}, classificacao = {}, situacao = { indGibscbs: true }, extras = {} } = {}) {
  const real = await carregarRepositorio();
  const tratamentoFinal = { ...TRATAMENTO_INTEGRAL, ...tratamento };
  const classificacaoFinal = { ...CLASSIFICACAO_PADRAO, ...classificacao };
  return {
    ...real,
    buscarTratamentoTributario: () => tratamentoFinal,
    buscarClassificacaoTributariaParaCalculo: () => classificacaoFinal,
    consultarSituacaoTributariaPorCodigo: () => situacao,
    ...extras,
  };
}

export const VINCULO_DO_CENARIO = Object.freeze({ tratamentoId: 900, classificacaoId: 900 });

/** Contexto de CBS em 2026, sem compra governamental, para o repositório e o item informados. */
export function contextoCbs(dados, sobrescritas = {}) {
  return {
    tributo: TRIBUTOS.CBS,
    codigoUf: null,
    codigoMunicipio: null,
    item: item(),
    tratamentoClassificacao: VINCULO_DO_CENARIO,
    impostoSeletivoCalculado: Decimal.ZERO,
    temTributacaoRegular: false,
    data: '2026-01-01',
    tpEnteGov: null,
    pRedutorCompraGov: Decimal.ZERO,
    dados,
    ...sobrescritas,
  };
}

/** Texto do valor com a escala preservada, ou nulo para valor ausente. */
export const texto = (valor) => (valor === null || valor === undefined ? null : valor.paraTexto());
