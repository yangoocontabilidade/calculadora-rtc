import { Decimal } from '../numerico/index.js';

const erroDeTabela = (mensagem) => new Error(`monofasia-combustiveis.json: ${mensagem}`);
const DATA = /^\d{4}-\d{2}-\d{2}$/;

function validarTabela(tabela) {
  const combustiveis = tabela?.combustiveis;
  if (combustiveis === null || typeof combustiveis !== 'object') throw erroDeTabela('combustiveis ausentes');
  for (const [codigo, combustivel] of Object.entries(combustiveis)) {
    if (!['L', 'KG'].includes(combustivel.unidade)) throw erroDeTabela(`${codigo}: unidade inválida`);
    if (combustivel.biocombustivel !== undefined && !(combustivel.biocombustivel in combustiveis)) {
      throw erroDeTabela(`${codigo}: biocombustível ${combustivel.biocombustivel} não cadastrado`);
    }
  }
  for (const vigencia of tabela.cbs ?? []) {
    if (!DATA.test(vigencia.inicio ?? '')) throw erroDeTabela('vigência da CBS sem início');
    for (const [codigo, valor] of Object.entries(vigencia.aliquotas ?? {})) {
      if (!(codigo in combustiveis)) throw erroDeTabela(`alíquota da CBS para combustível não cadastrado: ${codigo}`);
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
    const vigencia = (tabela.cbs ?? []).find((candidata) => vigente(candidata, data) && codigo in candidata.aliquotas);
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

  return Object.freeze({
    combustivel: (codigo) => tabela.combustiveis[codigo] ?? null,
    codigos: () => Object.keys(tabela.combustiveis),
    cbsAdRem,
    ibsSobreOValor,
  });
}
