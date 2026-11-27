import { Decimal, dividirPorCem } from '../numerico/index.js';
import { ErroDominio } from '../erros/index.js';
import { enteEquivalente } from './entes-governamentais.js';

const ZERO = Decimal.ZERO;

/** A partir desta data o valor da compra governamental é rateado conforme o ente comprador. */
const INICIO_DO_RATEIO = '2027-01-01';

/**
 * Grupo gTribCompraGov, com os nomes de campo do original.
 * @typedef {object} TributacaoCompraGovernamental
 * @property {Decimal} pAliqIBSUF
 * @property {Decimal} vTribIBSUF
 * @property {Decimal} pAliqIBSMun
 * @property {Decimal} vTribIBSMun
 * @property {Decimal} pAliqCBS
 * @property {Decimal} vTribCBS
 */

/** @returns {TributacaoCompraGovernamental} */
export function criarTributacaoCompraGovernamental(valores = {}) {
  return {
    pAliqIBSUF: valores.pAliqIBSUF ?? ZERO,
    vTribIBSUF: valores.vTribIBSUF ?? ZERO,
    pAliqIBSMun: valores.pAliqIBSMun ?? ZERO,
    vTribIBSMun: valores.vTribIBSMun ?? ZERO,
    pAliqCBS: valores.pAliqCBS ?? ZERO,
    vTribCBS: valores.vTribCBS ?? ZERO,
  };
}

/** Zera o grupo no lugar, como na suspensão com compra governamental. */
export function zerarValores(grupo) {
  Object.assign(grupo, criarTributacaoCompraGovernamental());
}

const possuiCompraGovernamental = (saida) => saida !== null && saida.compraGovernamental !== null;

/**
 * Une os grupos de compra governamental de cada tributo em um só. Só existe se os três tributos
 * calcularam a compra governamental; se apenas parte deles calculou, a consolidação falha.
 *
 * @param {object | null} cbs
 * @param {object | null} ibsEstadual
 * @param {object | null} ibsMunicipal
 * @returns {TributacaoCompraGovernamental | null}
 */
export function consolidarCompraGovernamental(cbs, ibsEstadual, ibsMunicipal) {
  const possui = [cbs, ibsEstadual, ibsMunicipal].map(possuiCompraGovernamental);
  if (possui.every(Boolean)) {
    return criarTributacaoCompraGovernamental({
      pAliqCBS: cbs.compraGovernamental.pAliqCBS,
      vTribCBS: cbs.compraGovernamental.vTribCBS,
      pAliqIBSUF: ibsEstadual.compraGovernamental.pAliqIBSUF,
      vTribIBSUF: ibsEstadual.compraGovernamental.vTribIBSUF,
      pAliqIBSMun: ibsMunicipal.compraGovernamental.pAliqIBSMun,
      vTribIBSMun: ibsMunicipal.compraGovernamental.vTribIBSMun,
    });
  }
  if (possui.some(Boolean)) {
    throw new ErroDominio({
      excecao: 'RuntimeException',
      mensagem: 'Erro ao consolidar valores de compras governamentais. Algum dos tributos não calculou compra governamental.',
    });
  }
  return null;
}

function exigir(valor, mensagem) {
  if (valor === null || valor === undefined) {
    throw new ErroDominio({ excecao: 'NullPointerException', mensagem });
  }
}

/**
 * Valores efetivos da compra governamental, com o rateio entre os entes. Antes de 2027 cada ente
 * fica com os próprios valores e o próprio grupo é devolvido. A partir de 2027 a União fica com
 * tudo; Estado e Município ficam com o IBS do outro ente e com a parte transferida da CBS. As
 * multiplicações e somas do rateio são exatas, sem arredondamento.
 *
 * @param {TributacaoCompraGovernamental} grupo
 * @param {number | null} tpEnteGov
 * @param {Decimal | null} pTransferenciaCBS percentual em percentagem
 * @param {string | null} data yyyy-MM-dd
 * @returns {TributacaoCompraGovernamental | null}
 */
export function valoresEfetivos(grupo, tpEnteGov, pTransferenciaCBS, data) {
  if (tpEnteGov === null || tpEnteGov === undefined) return null;
  exigir(data, 'Data do fato gerador obrigatória');
  exigir(pTransferenciaCBS, 'Percentual de transferência da CBS obrigatória');
  if (data < INICIO_DO_RATEIO) return grupo;

  const { pAliqCBS, vTribCBS, pAliqIBSUF, vTribIBSUF, pAliqIBSMun, vTribIBSMun } = grupo;
  const ente = enteEquivalente(tpEnteGov);
  if (ente === 'UNIAO') {
    return criarTributacaoCompraGovernamental({
      pAliqCBS: pAliqCBS.somar(pAliqIBSUF).somar(pAliqIBSMun),
      vTribCBS: vTribCBS.somar(vTribIBSUF).somar(vTribIBSMun),
    });
  }
  const fracaoTransferida = dividirPorCem(pTransferenciaCBS);
  const pAliqTransferida = pAliqCBS.multiplicar(fracaoTransferida);
  const vTribTransferido = vTribCBS.multiplicar(fracaoTransferida);
  const aliquotaDoEnte = pAliqTransferida.somar(pAliqIBSUF).somar(pAliqIBSMun);
  const valorDoEnte = vTribTransferido.somar(vTribIBSUF).somar(vTribIBSMun);
  const cbsRemanescente = { pAliqCBS: pAliqCBS.subtrair(pAliqTransferida), vTribCBS: vTribCBS.subtrair(vTribTransferido) };
  if (ente === 'ESTADO') {
    return criarTributacaoCompraGovernamental({ ...cbsRemanescente, pAliqIBSUF: aliquotaDoEnte, vTribIBSUF: valorDoEnte });
  }
  return criarTributacaoCompraGovernamental({ ...cbsRemanescente, pAliqIBSMun: aliquotaDoEnte, vTribIBSMun: valorDoEnte });
}
