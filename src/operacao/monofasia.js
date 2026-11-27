import { Decimal } from '../numerico/index.js';

const ZERO = Decimal.ZERO;

const etapa = (saida, nome) => saida?.grupoMonofasia?.[nome] ?? null;

/**
 * Monta um subgrupo de monofasia com a parte da CBS e a do IBS. O IBS monofásico tem alíquota
 * única no País e é calculado inteiro na posição do IBS estadual; a posição municipal fica zerada.
 */
function montarSubgrupo({ cbs, ibsEstadual, nomeDaEtapa, padrao, daCbs, doIbs }) {
  const etapaCbs = etapa(cbs, nomeDaEtapa);
  const etapaIbs = etapa(ibsEstadual, nomeDaEtapa);
  if (etapaIbs === null) return null;
  const grupo = { ...padrao, ...(etapaCbs === null ? {} : daCbs(etapaCbs)) };
  return { ...grupo, ...doIbs(etapaIbs) };
}

function montarPadrao(cbs, ibsEstadual) {
  return montarSubgrupo({
    cbs,
    ibsEstadual,
    nomeDaEtapa: 'tributoMonofasico',
    padrao: { qBCMono: ZERO, adRemIBS: ZERO, adRemCBS: ZERO, vIBSMono: ZERO, vCBSMono: ZERO },
    daCbs: (t) => ({ qBCMono: t.quantidade, adRemCBS: t.aliquotaAdRem, vCBSMono: t.valor }),
    doIbs: (t) => ({ qBCMono: t.quantidade, adRemIBS: t.aliquotaAdRem, vIBSMono: t.valor }),
  });
}

function montarRetencao(cbs, ibsEstadual) {
  return montarSubgrupo({
    cbs,
    ibsEstadual,
    nomeDaEtapa: 'tributoSujeitoRetencao',
    padrao: { qBCMonoReten: ZERO, adRemIBSReten: ZERO, vIBSMonoReten: ZERO, adRemCBSReten: ZERO, vCBSMonoReten: ZERO },
    daCbs: (t) => ({ qBCMonoReten: t.quantidade, adRemCBSReten: t.aliquotaAdRem, vCBSMonoReten: t.valor }),
    doIbs: (t) => ({ qBCMonoReten: t.quantidade, adRemIBSReten: t.aliquotaAdRem, vIBSMonoReten: t.valor }),
  });
}

function montarRetidoAnteriormente(cbs, ibsEstadual) {
  return montarSubgrupo({
    cbs,
    ibsEstadual,
    nomeDaEtapa: 'tributoRetido',
    padrao: { qBCMonoRet: ZERO, adRemIBSRet: ZERO, vIBSMonoRet: ZERO, adRemCBSRet: ZERO, vCBSMonoRet: ZERO },
    daCbs: (t) => ({ qBCMonoRet: t.quantidade, adRemCBSRet: t.aliquotaAdRem, vCBSMonoRet: t.valor }),
    doIbs: (t) => ({ qBCMonoRet: t.quantidade, adRemIBSRet: t.aliquotaAdRem, vIBSMonoRet: t.valor }),
  });
}

function montarDiferimento(cbs, ibsEstadual) {
  return montarSubgrupo({
    cbs,
    ibsEstadual,
    nomeDaEtapa: 'tributoDiferido',
    padrao: { pDifIBS: ZERO, vIBSMonoDif: ZERO, pDifCBS: ZERO, vCBSMonoDif: ZERO },
    daCbs: (t) => ({ pDifCBS: t.percentualDiferimento, vCBSMonoDif: t.valorDiferimento }),
    doIbs: (t) => ({ pDifIBS: t.percentualDiferimento, vIBSMonoDif: t.valorDiferimento }),
  });
}

/** Valor do subgrupo, ou zero se o subgrupo não existe. */
const valorDe = (grupo, campo) => (grupo === null ? ZERO : grupo[campo]);

/** Total do item sem ficar negativo. */
const naoNegativo = (valor) => (valor.sinal() < 0 ? ZERO : valor);

/**
 * Grupo gIBSCBSMono do item, ou nulo se nenhum subgrupo existe. Os totais do item seguem a nota
 * técnica: monofásico mais retenção menos diferimento. Na venda com diferimento integral
 * (620003) só há o subgrupo do diferimento, e a calculadora oficial apresentaria total negativo;
 * o total fica em zero.
 *
 * @param {object | null} cbs saída da CBS
 * @param {object | null} ibsEstadual saída do IBS estadual
 */
export function montarMonofasia(cbs, ibsEstadual) {
  const gMonoPadrao = montarPadrao(cbs, ibsEstadual);
  const gMonoReten = montarRetencao(cbs, ibsEstadual);
  const gMonoRet = montarRetidoAnteriormente(cbs, ibsEstadual);
  const gMonoDif = montarDiferimento(cbs, ibsEstadual);
  if (gMonoPadrao === null && gMonoReten === null && gMonoRet === null && gMonoDif === null) return null;
  return {
    gMonoPadrao,
    gMonoReten,
    gMonoRet,
    gMonoDif,
    vTotIBSMonoItem: naoNegativo(valorDe(gMonoPadrao, 'vIBSMono').somar(valorDe(gMonoReten, 'vIBSMonoReten')).subtrair(valorDe(gMonoDif, 'vIBSMonoDif'))),
    vTotCBSMonoItem: naoNegativo(valorDe(gMonoPadrao, 'vCBSMono').somar(valorDe(gMonoReten, 'vCBSMonoReten')).subtrair(valorDe(gMonoDif, 'vCBSMonoDif'))),
  };
}
