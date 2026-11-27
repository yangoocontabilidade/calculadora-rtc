import { Decimal, dividirPorCem } from '../numerico/index.js';
import { criarErro } from '../erros/index.js';

/**
 * Período em que o IBS dos combustíveis incide sobre o valor da operação (LC 214/2025, art. 344,
 * parágrafo único, III), usado quando a tabela dos combustíveis não o registra.
 */
const IBS_SOBRE_O_VALOR = Object.freeze({ inicio: '2027-01-01', fim: '2028-12-31' });

const FUNDAMENTACAO_DO_IBS_SOBRE_O_VALOR = 'LC 214/2025, art. 344, parágrafo único, III';

/** A CBS do biocombustível retido pelo adquirente é diferida integralmente na venda do produtor. */
const DIFERIMENTO_INTEGRAL = Decimal.UM;

const INFORMADA = Object.freeze({ situacao: 'INFORMADA', fundamentacao: 'Alíquota informada na entrada', fonte: null });

const ausente = (valor) => valor === null || valor === undefined;
const erro = (mensagem) => criarErro('ErroGenericoValidacaoException', { mensagem });

function variaveisUsadas(tratamento) {
  const texto = [
    tratamento.expressaoAliquota,
    tratamento.expressaoAliquotaEfetiva,
    tratamento.expressaoBaseCalculo,
    tratamento.expressaoTributoCalculado,
    tratamento.expressaoTributoDevido,
  ]
    .filter((expressao) => typeof expressao === 'string')
    .join(' ');
  const usa = (nome) => new RegExp(`\\b${nome}\\b`).test(texto);
  return { secundaria: usa('aliquotaAdRemSecundaria'), pBio: usa('pBio') };
}

function identificarCombustivel(entrada, dados) {
  const codigos = dados.codigosDeCombustivel();
  const codigo = entrada.codigo;
  if (ausente(codigo)) {
    throw erro(`Informe o combustível do item em combustivel.codigo (${codigos.join(', ') || 'código livre'})`);
  }
  const cadastro = dados.combustivel(codigo);
  if (cadastro === null && codigos.length > 0) {
    throw erro(`Combustível desconhecido: ${codigo}. Valores aceitos: ${codigos.join(', ')}`);
  }
  const biocombustivel = entrada.biocombustivel ?? cadastro?.biocombustivel ?? null;
  if (biocombustivel !== null && codigos.length > 0 && dados.combustivel(biocombustivel) === null) {
    throw erro(`Biocombustível desconhecido: ${biocombustivel}. Valores aceitos: ${codigos.join(', ')}`);
  }
  return { codigo, cadastro, biocombustivel };
}

/** Alíquota informada na entrada ou, na falta dela, a cadastrada; nula quando nenhuma existe. */
function informadaOuCadastrada(informada, cadastrada) {
  if (!ausente(informada)) return { valor: informada, ...INFORMADA };
  return cadastrada;
}

function exigir(aliquota, mensagem) {
  if (aliquota === null) throw erro(mensagem);
  return aliquota;
}

function percentualDoBiocombustivel(entrada, usado) {
  if (!usado) return null;
  if (ausente(entrada.percentualBiocombustivel)) {
    throw erro('Informe em combustivel.percentualBiocombustivel o percentual de biocombustível da mistura');
  }
  return entrada.percentualBiocombustivel;
}

function aliquotasDaCbs({ entrada, combustivel, data, usa, dados }) {
  const nome = combustivel.cadastro?.descricao ?? combustivel.codigo;
  const principal = exigir(
    informadaOuCadastrada(entrada.adRemCbs, dados.resolverCbsAdRemDoCombustivel(combustivel.codigo, data)),
    `Não há alíquota ad rem da CBS cadastrada para ${nome} em ${data}; informe-a em combustivel.adRemCbs`,
  );
  if (!usa.secundaria) return { principal, secundaria: null };
  const biocombustivel = combustivel.biocombustivel;
  if (biocombustivel === null) throw erro('Informe o biocombustível da mistura em combustivel.biocombustivel');
  const secundaria = exigir(
    informadaOuCadastrada(entrada.adRemCbsBiocombustivel, dados.resolverCbsAdRemDoCombustivel(biocombustivel, data)),
    `Não há alíquota ad rem da CBS cadastrada para ${biocombustivel} em ${data}; informe-a em combustivel.adRemCbsBiocombustivel`,
  );
  return { principal, secundaria };
}

function aliquotasDoIbsAdRem({ entrada, data, usa }) {
  const principal = exigir(
    informadaOuCadastrada(entrada.adRemIbs, null),
    `Não há alíquota ad rem do IBS sobre combustíveis fixada para ${data}; informe-a em combustivel.adRemIbs`,
  );
  if (!usa.secundaria) return { principal, secundaria: null };
  const secundaria = exigir(
    informadaOuCadastrada(entrada.adRemIbsBiocombustivel, null),
    'Informe a alíquota ad rem do IBS do biocombustível em combustivel.adRemIbsBiocombustivel',
  );
  return { principal, secundaria };
}

const valorOuZero = (aliquota) => aliquota?.valor ?? Decimal.ZERO;

function parametros({ principal, secundaria, pBio, variacao, adValorem = null }) {
  return {
    aliquotaAdRemPrincipal: principal,
    aliquotaAdRemSecundaria: secundaria,
    percentualBiocombustivel: pBio === null ? null : dividirPorCem(pBio),
    variacaoPontoPercentual: variacao,
    percentualDiferimento: DIFERIMENTO_INTEGRAL,
    adValorem,
  };
}

/** Situação do conjunto: informada prevalece, depois projeção, depois oficial. */
function situacaoDoConjunto(aliquotas) {
  const situacoes = aliquotas.filter((aliquota) => aliquota !== null).map((aliquota) => aliquota.situacao);
  if (situacoes.includes('INFORMADA')) return 'INFORMADA';
  if (situacoes.includes('PROJECAO')) return 'PROJECAO';
  return situacoes[0] ?? 'OFICIAL';
}

function descreverGrupo(aliquotas, { adValorem = null, fundamentacao = null, fonte = null } = {}) {
  const [principal, secundaria] = aliquotas;
  const origem = [principal, secundaria].find((aliquota) => aliquota !== null && aliquota.situacao !== 'INFORMADA') ?? principal;
  return {
    adRem: principal?.valor ?? null,
    adRemBiocombustivel: secundaria?.valor ?? null,
    adValorem,
    situacao: situacaoDoConjunto([principal, secundaria, adValorem === null ? null : { situacao: adValorem.situacao }]),
    fundamentacao: fundamentacao ?? origem?.fundamentacao ?? null,
    fonte: fonte ?? origem?.fonte ?? null,
  };
}

/** Alíquota do IBS sobre o valor da operação: a soma das nominais estadual e municipal do item. */
function ibsSobreOValor(item, aplicadas) {
  const nominais = item.aliquotasNominais ?? {};
  if (ausente(nominais.ibsEstadual) || ausente(nominais.ibsMunicipal)) {
    throw erro('Informe as alíquotas do IBS em aliquotasNominais: em 2027 e 2028 o IBS sobre combustíveis incide sobre o valor da operação');
  }
  const informada = ['ibsEstadual', 'ibsMunicipal'].some((componente) => aplicadas?.[componente]?.situacao === 'INFORMADA');
  return { valor: nominais.ibsEstadual.somar(nominais.ibsMunicipal), situacao: informada ? 'INFORMADA' : 'OFICIAL' };
}

/**
 * Parâmetros da monofasia do item, por tributo, e a descrição das alíquotas aplicadas.
 *
 * A CBS usa a alíquota ad rem informada ou a cadastrada para o combustível. O IBS é um só para
 * o País e fica, por inteiro, na posição do IBS estadual: em 2027 e 2028 incide sobre o valor da
 * operação, nas etapas em que a CBS é cobrada; a partir de 2029, pela alíquota ad rem informada.
 *
 * @param {object} contexto
 * @param {object} contexto.item item com as alíquotas nominais já completadas
 * @param {string} contexto.data
 * @param {object} contexto.tratamento tratamento tributário com as expressões
 * @param {object | null} contexto.aliquotasAplicadas alíquotas gerais aplicadas ao item
 * @param {object} contexto.dados repositório
 */
export function prepararMonofasia({ item, data, tratamento, aliquotasAplicadas, dados }) {
  const entrada = item.combustivel;
  if (ausente(entrada)) {
    throw erro('Item com tributação monofásica de combustíveis: informe o grupo combustivel com o código do combustível');
  }
  const combustivel = identificarCombustivel(entrada, dados);
  const unidade = combustivel.cadastro?.unidade;
  if (unidade !== undefined && item.unidade?.toUpperCase() !== unidade) {
    throw erro(`A quantidade de ${combustivel.codigo} deve ser informada em ${unidade}: informe a unidade ${unidade} no item`);
  }
  const usa = variaveisUsadas(tratamento);
  const pBio = percentualDoBiocombustivel(entrada, usa.pBio);
  const variacao = entrada.variacaoPontoPercentual ?? Decimal.ZERO;
  const cbs = aliquotasDaCbs({ entrada, combustivel, data, usa, dados });

  const periodo = dados.periodoDoIbsSobreOValorDoCombustivel() ?? IBS_SOBRE_O_VALOR;
  const sobreOValor = data >= periodo.inicio && data <= periodo.fim;
  if (sobreOValor && (!ausente(entrada.adRemIbs) || !ausente(entrada.adRemIbsBiocombustivel))) {
    throw erro('Em 2027 e 2028 o IBS sobre combustíveis não é ad rem: incide sobre o valor da operação pelas alíquotas de aliquotasNominais');
  }
  const regra = sobreOValor ? dados.regraDoIbsSobreOValorDoCombustivel(data) : null;
  const ibsAdValorem = sobreOValor ? ibsSobreOValor(item, aliquotasAplicadas) : null;
  const ibs = sobreOValor ? { principal: null, secundaria: null } : aliquotasDoIbsAdRem({ entrada, data, usa });

  const comuns = { pBio, variacao };
  const zerado = parametros({ principal: Decimal.ZERO, secundaria: Decimal.ZERO, ...comuns });
  return {
    parametros: {
      cbs: parametros({ principal: cbs.principal.valor, secundaria: valorOuZero(cbs.secundaria), ...comuns }),
      ibsEstadual: sobreOValor
        ? { ...zerado, adValorem: dividirPorCem(ibsAdValorem.valor) }
        : parametros({ principal: ibs.principal.valor, secundaria: valorOuZero(ibs.secundaria), ...comuns }),
      ibsMunicipal: zerado,
    },
    aplicadas: {
      combustivel: combustivel.codigo,
      descricao: combustivel.cadastro?.descricao ?? null,
      unidade: combustivel.cadastro?.unidade ?? null,
      ressalva: combustivel.cadastro?.ressalva ?? null,
      biocombustivel: usa.secundaria ? combustivel.biocombustivel : null,
      percentualBiocombustivel: pBio,
      cbs: descreverGrupo([cbs.principal, cbs.secundaria]),
      ibs: sobreOValor
        ? descreverGrupo([null, null], {
            adValorem: ibsAdValorem,
            fundamentacao: regra?.fundamentacao ?? FUNDAMENTACAO_DO_IBS_SOBRE_O_VALOR,
            fonte: regra?.fonte ?? null,
          })
        : descreverGrupo([ibs.principal, ibs.secundaria]),
    },
  };
}

/** Descrição da monofasia aplicada em formato JSON, com os decimais em texto. */
export function monofasiaParaJson(aplicadas) {
  if (aplicadas === null || aplicadas === undefined) return null;
  const texto = (valor) => valor?.paraTextoPlano() ?? null;
  const grupo = (descricao) => ({
    ...descricao,
    adRem: texto(descricao.adRem),
    adRemBiocombustivel: texto(descricao.adRemBiocombustivel),
    adValorem: texto(descricao.adValorem?.valor),
  });
  return {
    ...aplicadas,
    percentualBiocombustivel: texto(aplicadas.percentualBiocombustivel),
    cbs: grupo(aplicadas.cbs),
    ibs: grupo(aplicadas.ibs),
  };
}
