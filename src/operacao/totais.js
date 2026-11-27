import { Decimal, totalizar } from '../numerico/index.js';

const ZERO = Decimal.ZERO;

const valorOuZero = (valor) => valor ?? ZERO;

const ibsCbsDe = (objeto) => objeto.tribCalc?.IBSCBS ?? null;
const grupoDe = (objeto) => ibsCbsDe(objeto)?.gIBSCBS ?? null;
const impostoSeletivoDe = (objeto) => objeto.tribCalc?.IS ?? null;

/** Soma exata de um campo nos objetos que atendem ao critério; nulo se nenhum atende. */
function somarOndeHouver(objetos, possui, campos) {
  const selecionados = objetos.filter(possui);
  if (selecionados.length === 0) return null;
  return Object.fromEntries(
    Object.entries(campos).map(([nome, ler]) => [nome, totalizar(selecionados.map((objeto) => valorOuZero(ler(objeto))))]),
  );
}

const zeros = (...campos) => Object.fromEntries(campos.map((campo) => [campo, ZERO]));

const valorDiferido = (grupo) => (grupo?.gDif ? valorOuZero(grupo.gDif.vDif) : ZERO);
const valorDevolvido = (grupo) => (grupo?.gDevTrib ? valorOuZero(grupo.gDevTrib.vDevTrib) : ZERO);

function totalDoImpostoSeletivo(objetos) {
  return somarOndeHouver(objetos, (o) => impostoSeletivoDe(o) !== null, { vIS: (o) => impostoSeletivoDe(o).vIS });
}

function totalDoIbsEstadual(objetos) {
  const ler = (o) => grupoDe(o).gIBSUF;
  return (
    somarOndeHouver(objetos, (o) => grupoDe(o)?.gIBSUF != null, {
      vDif: (o) => valorDiferido(ler(o)),
      vDevTrib: (o) => valorDevolvido(ler(o)),
      vIBSUF: (o) => ler(o).vIBSUF,
    }) ?? zeros('vDif', 'vDevTrib', 'vIBSUF')
  );
}

function totalDoIbsMunicipal(objetos) {
  const ler = (o) => grupoDe(o).gIBSMun;
  return (
    somarOndeHouver(objetos, (o) => grupoDe(o)?.gIBSMun != null, {
      vDif: (o) => valorDiferido(ler(o)),
      vDevTrib: (o) => valorDevolvido(ler(o)),
      vIBSMun: (o) => ler(o).vIBSMun,
    }) ?? zeros('vDif', 'vDevTrib', 'vIBSMun')
  );
}

/** O crédito presumido ainda não é calculado; os totais dele somam zero. */
function totalDoIbs(objetos) {
  const gIBSUF = totalDoIbsEstadual(objetos);
  const gIBSMun = totalDoIbsMunicipal(objetos);
  return { gIBSUF, gIBSMun, vIBS: gIBSUF.vIBSUF.somar(gIBSMun.vIBSMun), vCredPres: ZERO, vCredPresCondSus: ZERO };
}

function totalDaCbs(objetos) {
  const ler = (o) => grupoDe(o).gCBS;
  return (
    somarOndeHouver(objetos, (o) => grupoDe(o)?.gCBS != null, {
      vDif: (o) => valorDiferido(ler(o)),
      vDevTrib: (o) => valorDevolvido(ler(o)),
      vCBS: (o) => ler(o).vCBS,
      vCredPres: () => ZERO,
      vCredPresCondSus: () => ZERO,
    }) ?? zeros('vDif', 'vDevTrib', 'vCBS', 'vCredPres', 'vCredPresCondSus')
  );
}

const monofasiaDe = (objeto) => ibsCbsDe(objeto)?.gIBSCBSMono ?? null;
const campoDoSubgrupo = (subgrupo, campo) => (o) => monofasiaDe(o)[subgrupo]?.[campo] ?? ZERO;

/** Soma os valores monofásicos sem descontar o diferimento, ao contrário do total do item. */
function totalDaMonofasia(objetos) {
  return (
    somarOndeHouver(objetos, (o) => monofasiaDe(o) !== null, {
      vIBSMono: campoDoSubgrupo('gMonoPadrao', 'vIBSMono'),
      vCBSMono: campoDoSubgrupo('gMonoPadrao', 'vCBSMono'),
      vIBSMonoReten: campoDoSubgrupo('gMonoReten', 'vIBSMonoReten'),
      vCBSMonoReten: campoDoSubgrupo('gMonoReten', 'vCBSMonoReten'),
      vIBSMonoRet: campoDoSubgrupo('gMonoRet', 'vIBSMonoRet'),
      vCBSMonoRet: campoDoSubgrupo('gMonoRet', 'vCBSMonoRet'),
    }) ?? zeros('vIBSMono', 'vCBSMono', 'vIBSMonoReten', 'vCBSMonoReten', 'vIBSMonoRet', 'vCBSMonoRet')
  );
}

function totalDoEstornoDeCredito(objetos) {
  return somarOndeHouver(objetos, (o) => ibsCbsDe(o)?.gEstornoCred != null, {
    vIBSEstCred: (o) => ibsCbsDe(o).gEstornoCred.vIBSEstCred,
    vCBSEstCred: (o) => ibsCbsDe(o).gEstornoCred.vCBSEstCred,
  });
}

/** Os grupos de IBS, CBS e monofasia existem sempre, ainda que zerados, porque o leiaute os exige. */
function totalDoIbsCbs(objetos) {
  if (objetos.length === 0) return null;
  return {
    vBCIBSCBS: totalizar(objetos.filter((o) => grupoDe(o)?.vBC != null).map((o) => grupoDe(o).vBC)),
    gIBS: totalDoIbs(objetos),
    gCBS: totalDaCbs(objetos),
    gMono: totalDaMonofasia(objetos),
    gEstornoCred: totalDoEstornoDeCredito(objetos),
  };
}

/**
 * Totais da operação (grupo total do resultado), com somas exatas.
 * @param {{ tribCalc: object | null }[]} objetos
 */
export function totalizarOperacao(objetos) {
  return {
    tribCalc: {
      ISTot: totalDoImpostoSeletivo(objetos),
      IBSCBSTot: totalDoIbsCbs(objetos),
    },
  };
}
