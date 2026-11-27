import { Decimal } from '../numerico/index.js';

const erroDeTabela = (mensagem) => new Error(`monofasia-combustiveis.json: ${mensagem}`);
const DATA = /^\d{4}-\d{2}-\d{2}$/;

function validarTabela(tabela) {
  const combustiveis = tabela?.combustiveis;
  if (combustiveis === null || typeof combustiveis !== 'object') throw erroDeTabela('combustiveis ausentes');
  for (const [codigo, combustivel] of Object.entries(combustiveis)) {
    if (!['L', 'KG'].includes(combustivel.unidade)) throw erroDeTabela(`${codigo}: unidade inválida`);
    if (combustivel.biocombustivel !== undefined && !Object.hasOwn(combustiveis, combustivel.biocombustivel)) {
      throw erroDeTabela(`${codigo}: biocombustível ${combustivel.biocombustivel} não cadastrado`);
    }
  }
  for (const vigencia of tabela.cbs ?? []) {
    if (!DATA.test(vigencia.inicio ?? '')) throw erroDeTabela('vigência da CBS sem início');
    if (vigencia.aliquotas === null || typeof vigencia.aliquotas !== 'object') throw erroDeTabela(`vigência da CBS de ${vigencia.inicio} sem alíquotas`);
    for (const [codigo, valor] of Object.entries(vigencia.aliquotas)) {
      if (!Object.hasOwn(combustiveis, codigo)) throw erroDeTabela(`alíquota da CBS para combustível não cadastrado: ${codigo}`);
      Decimal.de(valor);
    }
  }
  const sobreOValor = tabela.ibs_sobre_o_valor;
  if (sobreOValor !== undefined && (!DATA.test(sobreOValor.inicio ?? '') || !DATA.test(sobreOValor.fim ?? ''))) {
    throw erroDeTabela('período do IBS sobre o valor da operação inválido');
  }
}

const vigente = ({ inicio, fim }, data) => inicio <= data && (fim === null || fim === undefined || data <= fim);

/**
 * Alíquotas do regime específico dos combustíveis (LC 214/2025, arts. 172 a 180).
 *
 * @param {object} tabela conteúdo de `monofasia-combustiveis.json`
 */
export function criarResolvedorDaMonofasia(tabela) {
  validarTabela(tabela);
  const fonte = (chave) => tabela.fontes?.[chave] ?? null;

  /**
   * Alíquota ad rem da CBS do combustível na data, em reais por litro ou quilograma.
   *
   * @param {string} codigo
   * @param {string} data yyyy-MM-dd
   * @returns {import('./resolvedor.js').AliquotaResolvida | null} nulo sem alíquota vigente
   */
  function cbsAdRem(codigo, data) {
    const vigencia = (tabela.cbs ?? []).find((candidata) => vigente(candidata, data) && Object.hasOwn(candidata.aliquotas, codigo));
    if (vigencia === undefined) return null;
    return {
      valor: Decimal.de(vigencia.aliquotas[codigo]),
      situacao: vigencia.situacao,
      fundamentacao: vigencia.fundamentacao,
      fonte: fonte(vigencia.fonte),
    };
  }

  /**
   * Regra do IBS sobre o valor da operação, quando a data está no período em que ela vale.
   *
   * @param {string} data yyyy-MM-dd
   * @returns {{ fundamentacao: string, fonte: string | null } | null}
   */
  function ibsSobreOValor(data) {
    const regra = tabela.ibs_sobre_o_valor;
    if (regra === undefined || !vigente(regra, data)) return null;
    return { fundamentacao: regra.fundamentacao, fonte: fonte(regra.fonte) };
  }

  /**
   * Período em que o IBS incide sobre o valor da operação, como registrado na tabela.
   *
   * @returns {{ inicio: string, fim: string } | null} nulo se a tabela não o registra
   */
  function periodoDoIbsSobreOValor() {
    const regra = tabela.ibs_sobre_o_valor;
    return regra === undefined ? null : { inicio: regra.inicio, fim: regra.fim };
  }

  return Object.freeze({
    /** Cadastro do combustível, ou nulo se o código não está na tabela. */
    combustivel: (codigo) => (Object.hasOwn(tabela.combustiveis, codigo) ? tabela.combustiveis[codigo] : null),
    /** Códigos dos combustíveis cadastrados. */
    codigos: () => Object.keys(tabela.combustiveis),
    cbsAdRem,
    ibsSobreOValor,
    periodoDoIbsSobreOValor,
  });
}
