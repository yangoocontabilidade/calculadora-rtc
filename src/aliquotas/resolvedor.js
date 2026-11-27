import { Decimal } from '../numerico/index.js';

/** Componentes das alíquotas gerais, com o nome usado em `aliquotasNominais`. */
export const COMPONENTES = Object.freeze(['cbs', 'ibsEstadual', 'ibsMunicipal']);

/** As alíquotas próprias de Estados e Municípios só valem a partir de 2029: em 2027 e 2028 a lei fixa o IBS (LC 214/2025, art. 344). */
const ANO_DAS_ALIQUOTAS_PROPRIAS = 2029;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

const ESFERAS = Object.freeze({ ibsEstadual: 'estadual', ibsMunicipal: 'municipal' });
const SITUACOES = new Set(['OFICIAL', 'PROJECAO']);

/**
 * @typedef {object} AliquotaResolvida
 * @property {Decimal} valor alíquota em pontos percentuais
 * @property {'OFICIAL' | 'PROJECAO' | 'LEI_DO_ENTE' | 'INFORMADA'} situacao
 * @property {string} fundamentacao
 * @property {string | null} fonte endereço da fonte, quando há
 */

/**
 * @typedef {object} AliquotaPropria
 * @property {'estadual' | 'municipal'} esfera
 * @property {number} codigo código da UF ou código IBGE do Município
 * @property {string} inicio yyyy-MM-dd
 * @property {string | null} [fim] yyyy-MM-dd, inclusivo
 * @property {string} [valor] alíquota fixada pelo ente, em pontos percentuais
 * @property {string} [variacao] acréscimo ou decréscimo sobre a alíquota de referência, em pontos percentuais
 * @property {string} fundamentacao lei do ente
 * @property {string | null} [fonte]
 */

/**
 * Alíquotas resolvidas em formato JSON, com os valores em texto. Sem alíquotas resolvidas, os três
 * componentes saem nulos; um componente não aplicado ao item também sai nulo.
 * @param {Record<string, AliquotaResolvida | null> | null} aliquotas
 */
export function aliquotasParaJson(aliquotas) {
  const paraJson = (aliquota) => aliquota === null || aliquota === undefined ? null : ({
    valor: aliquota.valor.paraTextoPlano(),
    situacao: aliquota.situacao,
    fundamentacao: aliquota.fundamentacao,
    fonte: aliquota.fonte,
  });
  return Object.fromEntries(COMPONENTES.map((componente) => [componente, paraJson(aliquotas?.[componente])]));
}

function erroDeTabela(mensagem) {
  return new Error(`aliquotas-gerais.json: ${mensagem}`);
}

function validarTabela(tabela) {
  if (!Array.isArray(tabela?.anos) || tabela.anos.length === 0) throw erroDeTabela('lista de anos ausente');
  let anterior = 0;
  for (const linha of tabela.anos) {
    if (!Number.isInteger(linha.ano) || linha.ano <= anterior) throw erroDeTabela(`anos fora de ordem em ${linha.ano}`);
    anterior = linha.ano;
    for (const componente of COMPONENTES) {
      const aliquota = linha[componente];
      if (!aliquota || !SITUACOES.has(aliquota.situacao)) throw erroDeTabela(`${componente} de ${linha.ano} sem situação válida`);
      Decimal.de(aliquota.valor);
    }
  }
}

function validarProprias(proprias) {
  const erro = (mensagem) => new Error(`aliquotas-proprias.json: ${mensagem}`);
  if (!Array.isArray(proprias)) throw erro('o conteúdo deve ser uma lista');
  for (const propria of proprias) {
    const descricao = `alíquota própria ${propria?.esfera} ${propria?.codigo}`;
    if (!['estadual', 'municipal'].includes(propria?.esfera)) throw erro(`${descricao}: esfera inválida`);
    if (!Number.isInteger(propria.codigo)) throw erro(`${descricao}: código inválido`);
    if ((propria.valor === undefined) === (propria.variacao === undefined)) {
      throw erro(`${descricao}: informe valor ou variacao, não os dois`);
    }
    Decimal.de(propria.valor ?? propria.variacao);
    if (!DATA.test(propria.inicio ?? '')) throw erro(`${descricao}: início inválido`);
    if (propria.fim !== undefined && propria.fim !== null && !DATA.test(propria.fim)) throw erro(`${descricao}: fim inválido`);
  }
}

const vigente = (propria, data) => propria.inicio <= data && (propria.fim === undefined || propria.fim === null || data <= propria.fim);

/**
 * Resolve as alíquotas gerais de CBS, IBS estadual e IBS municipal na data, no Estado e no
 * Município da operação.
 *
 * Usa a lei do ente, quando registrada em `proprias`, e, na falta dela, a alíquota geral da
 * tabela, que é a de referência da esfera (LC 214/2025, art. 14, § 3º). Anos posteriores ao
 * último da tabela usam o último ano (art. 366).
 *
 * @param {object} tabela conteúdo de `aliquotas-gerais.json`
 * @param {AliquotaPropria[]} [proprias] conteúdo de `aliquotas-proprias.json`
 */
export function criarResolvedorDeAliquotas(tabela, proprias = []) {
  validarTabela(tabela);
  validarProprias(proprias);
  const primeiroAno = tabela.anos[0].ano;

  function gerais(ano) {
    if (ano < primeiroAno) return null;
    const linha = tabela.anos.filter((candidata) => candidata.ano <= ano).pop();
    const resultado = {};
    for (const componente of COMPONENTES) {
      const geral = linha[componente];
      resultado[componente] = {
        valor: Decimal.de(geral.valor),
        situacao: geral.situacao,
        fundamentacao: geral.fundamentacao,
        fonte: tabela.fontes?.[geral.fonte] ?? null,
      };
    }
    return resultado;
  }

  /**
   * @param {{ data: string, codigoUf: number | null, codigoMunicipio: number | null }} local
   * @returns {Record<'cbs' | 'ibsEstadual' | 'ibsMunicipal', AliquotaResolvida> | null} nulo antes do primeiro ano da tabela
   */
  function resolver({ data, codigoUf, codigoMunicipio }) {
    const ano = Number(data.slice(0, 4));
    const resultado = gerais(ano);
    if (resultado !== null && ano >= ANO_DAS_ALIQUOTAS_PROPRIAS) {
      for (const [componente, esfera] of Object.entries(ESFERAS)) {
        const codigo = esfera === 'estadual' ? codigoUf : codigoMunicipio;
        const propria = proprias.find((candidata) => candidata.esfera === esfera && candidata.codigo === codigo && vigente(candidata, data));
        if (!propria) continue;
        const referencia = resultado[componente].valor;
        resultado[componente] = {
          valor: propria.valor === undefined ? referencia.somar(Decimal.de(propria.variacao)) : Decimal.de(propria.valor),
          situacao: 'LEI_DO_ENTE',
          fundamentacao: propria.fundamentacao,
          fonte: propria.fonte ?? null,
        };
      }
    }
    return resultado;
  }

  /**
   * Alíquotas de referência da data, usadas para distribuir montantes fixos entre os tributos. São
   * as alíquotas gerais da tabela, sem as alíquotas próprias dos entes, exceto a CBS de 2027 e
   * 2028, que volta à referência sem a redução de 0,1 ponto percentual do art. 347 da LC 214/2025.
   *
   * @param {{ data: string }} local
   * @returns {Record<'cbs' | 'ibsEstadual' | 'ibsMunicipal', AliquotaResolvida> | null} nulo antes do primeiro ano da tabela
   */
  function referencias({ data }) {
    const ano = Number(data.slice(0, 4));
    const resolvidas = gerais(ano);
    if (resolvidas === null) return null;
    const referenciaCbs = tabela.premissas?.cbs_referencia;
    if ((ano === 2027 || ano === 2028) && referenciaCbs) {
      return { ...resolvidas, cbs: { ...resolvidas.cbs, valor: Decimal.de(referenciaCbs.valor), fundamentacao: referenciaCbs.fundamentacao } };
    }
    return resolvidas;
  }

  return Object.freeze({ resolver, referencias });
}
