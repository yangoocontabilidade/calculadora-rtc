import { Decimal } from '../numerico/index.js';
import { consolidarCompraGovernamental, valoresEfetivos, zerarValores } from './compra-governamental.js';
import { montarMonofasia } from './monofasia.js';

const ZERO = Decimal.ZERO;

/** Campos da compra governamental efetiva que cabem a cada tributo. */
const CAMPOS_DA_COMPRA = Object.freeze({
  cbs: { aliquota: 'pAliqCBS', valor: 'vTribCBS' },
  ibsEstadual: { aliquota: 'pAliqIBSUF', valor: 'vTribIBSUF' },
  ibsMunicipal: { aliquota: 'pAliqIBSMun', valor: 'vTribIBSMun' },
});

/**
 * Leva a compra governamental efetiva para a saída do tributo. O grupo de redução é criado com
 * percentual zero se não existe. Na suspensão o grupo principal fica zerado e a tributação
 * regular recebe os valores da compra; sem suspensão, a alíquota efetiva e o valor devido passam
 * a ser os da compra.
 */
function aplicarCompraGovernamental(saida, compraEfetiva, campos) {
  if (saida === null || compraEfetiva === null) return;
  saida.grupoReducao ??= { pRedAliq: ZERO, pAliqEfet: null };
  const reducao = saida.grupoReducao;
  const regular = saida.tributacaoRegular;
  if (regular !== null) {
    reducao.pRedAliq = ZERO;
    reducao.pAliqEfet = ZERO;
    saida.tributoDevido = ZERO;
    regular.aliquotaEfetiva = compraEfetiva[campos.aliquota];
    regular.tributoDevido = compraEfetiva[campos.valor];
  } else {
    reducao.pAliqEfet = compraEfetiva[campos.aliquota];
    saida.tributoDevido = compraEfetiva[campos.valor];
  }
}

/** Primeira base presente entre CBS, IBS estadual e IBS municipal. */
function baseDoGrupo(saidas) {
  for (const saida of saidas) {
    if (saida !== null && saida.baseCalculo !== null && saida.baseCalculo !== undefined) return saida.baseCalculo;
  }
  return null;
}

function grupoDiferimento(saida) {
  const grupo = saida.grupoDiferimento;
  return grupo === null ? null : { pDif: grupo.pDif, vDif: grupo.vDif };
}

function grupoDoTributo(saida, campoAliquota, campoValor) {
  if (saida === null) return null;
  return {
    [campoAliquota]: saida.aliquota,
    gDif: grupoDiferimento(saida),
    gDevTrib: null,
    gRed: saida.grupoReducao,
    [campoValor]: saida.tributoDevido,
    memoriaCalculo: saida.memoriaCalculo,
  };
}

/**
 * Tributação regular agregada: cada tributo que traz o grupo contribui com a própria parcela, e o
 * resultado só é nulo se nenhum o traz. Na calculadora oficial a agregação é encadeada e se perde
 * quando o IBS estadual ou o municipal não traz o grupo, ainda que a CBS o traga.
 */
function agregarTributacaoRegular(cbs, ibsEstadual, ibsMunicipal) {
  let grupo = acrescentarRegular(cbs, null, 'pAliqEfetRegCBS', 'vTribRegCBS');
  grupo = acrescentarRegular(ibsEstadual, grupo, 'pAliqEfetRegIBSUF', 'vTribRegIBSUF');
  return acrescentarRegular(ibsMunicipal, grupo, 'pAliqEfetRegIBSMun', 'vTribRegIBSMun');
}

function acrescentarRegular(saida, grupo, campoAliquota, campoValor) {
  const regular = saida?.tributacaoRegular ?? null;
  if (regular === null) return grupo;
  const atual = grupo ?? {
    CSTReg: regular.cst,
    cClassTribReg: regular.cClassTrib,
    pAliqEfetRegIBSUF: ZERO,
    vTribRegIBSUF: ZERO,
    pAliqEfetRegIBSMun: ZERO,
    vTribRegIBSMun: ZERO,
    pAliqEfetRegCBS: ZERO,
    vTribRegCBS: ZERO,
  };
  atual[campoAliquota] = regular.aliquotaEfetiva;
  atual[campoValor] = regular.tributoDevido;
  return atual;
}

function somaDoIbs(gIBSUF, gIBSMun) {
  const estadual = gIBSUF === null ? ZERO : gIBSUF.vIBSUF;
  const municipal = gIBSMun === null ? ZERO : gIBSMun.vIBSMun;
  return estadual.somar(municipal);
}

/**
 * Grupo gIBSCBS. Nulo quando nenhum tributo foi calculado. O percentual de transferência da CBS
 * só é consultado quando há compra governamental, a única situação em que é usado.
 *
 * @param {{ cbs: object | null, ibsEstadual: object | null, ibsMunicipal: object | null }} saidas
 * @param {{ tpEnteGov: number | null, data: string, dados: object }} contexto
 */
export function montarGrupoIbsCbs({ cbs, ibsEstadual, ibsMunicipal }, { tpEnteGov, data, dados }) {
  if (cbs === null && ibsEstadual === null && ibsMunicipal === null) return null;
  const compraGovernamental = consolidarCompraGovernamental(cbs, ibsEstadual, ibsMunicipal);
  const compraEfetiva =
    compraGovernamental === null
      ? null
      : valoresEfetivos(compraGovernamental, tpEnteGov, dados.buscarPercentualTransferenciaCbs(data), data);

  aplicarCompraGovernamental(cbs, compraEfetiva, CAMPOS_DA_COMPRA.cbs);
  aplicarCompraGovernamental(ibsEstadual, compraEfetiva, CAMPOS_DA_COMPRA.ibsEstadual);
  aplicarCompraGovernamental(ibsMunicipal, compraEfetiva, CAMPOS_DA_COMPRA.ibsMunicipal);

  const vBC = baseDoGrupo([cbs, ibsEstadual, ibsMunicipal]);
  const gIBSUF = grupoDoTributo(ibsEstadual, 'pIBSUF', 'vIBSUF');
  const gIBSMun = grupoDoTributo(ibsMunicipal, 'pIBSMun', 'vIBSMun');
  const vIBS = somaDoIbs(gIBSUF, gIBSMun);
  const gCBS = grupoDoTributo(cbs, 'pCBS', 'vCBS');
  const gTribRegular = agregarTributacaoRegular(cbs, ibsEstadual, ibsMunicipal);

  if (gTribRegular !== null && compraGovernamental !== null) zerarValores(compraGovernamental);

  return { vBC, gIBSUF, gIBSMun, vIBS, gCBS, gTribRegular, gTribCompraGov: compraGovernamental };
}

/**
 * Grupo IBSCBS do item. Com monofasia, o grupo gIBSCBS não é montado.
 * @param {{ cst: string, cClassTrib: string }} item
 */
export function montarIbsCbs(item, saidas, contexto) {
  const gIBSCBSMono = montarMonofasia(saidas.cbs, saidas.ibsEstadual);
  return {
    CST: item.cst,
    cClassTrib: item.cClassTrib,
    indDoacao: null,
    gIBSCBS: gIBSCBSMono === null ? montarGrupoIbsCbs(saidas, contexto) : null,
    gIBSCBSMono,
    gTransfCred: null,
    gAjusteCompet: null,
    gEstornoCred: null,
    gCredPresOper: null,
    gCredPresIBSZFM: null,
  };
}
