import { Decimal, subtrair } from '../numerico/index.js';
import { criarErro } from '../erros/index.js';
import { BASES, ELEMENTOS_DA_BASE, OPERACOES, compoeBase, motivoDeNaoComposicao } from './elementos.js';

const ausente = (valor) => valor === null || valor === undefined;

/**
 * Bases do regime geral, do Imposto Seletivo e do Simples Nacional a partir dos componentes de
 * NF-e ou NFC-e. Componente nulo ou zero é ignorado; componente informado fora do contexto gera
 * aviso. Os avisos seguem a ordem de declaração dos componentes (no original a ordem varia entre
 * execuções). Não há verificação de base negativa.
 *
 * @param {object} contexto
 * @param {Record<string, Decimal | null | undefined>} contexto.componentes
 * @param {number} contexto.ano
 * @param {string | null} contexto.natureza `BEM`, `SERVICO` ou nulo
 * @param {number | null} contexto.tipoDocumento
 * @returns {{ baseRG: Decimal, baseIS: Decimal, baseSN: Decimal, avisos: string[] }} bases com escala 8
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException se o documento não é 55 nem 65
 */
export function calcularBasesDosComponentes({ componentes, ano, natureza, tipoDocumento }) {
  if (tipoDocumento !== 55 && tipoDocumento !== 65) {
    throw criarErro('CampoInvalidoException', { mensagem: 'Tipo de documento deve ser 55 (NF-e) ou 65 (NFC-e)' });
  }
  if (ausente(componentes)) throw new TypeError('Componentes da base não informados');
  const somas = { RG: [], IS: [], SN: [] };
  const subtracoes = { RG: [], IS: [], SN: [] };
  const avisos = [];
  for (const item of ELEMENTOS_DA_BASE) {
    const valor = componentes[item.campo];
    const informado = !ausente(valor) && !valor.ehZero();
    if (!compoeBase(item, ano, natureza, tipoDocumento)) {
      if (informado) avisos.push(motivoDeNaoComposicao(item, ano, natureza, tipoDocumento));
      continue;
    }
    if (!informado) continue;
    const destino = item.operacao === OPERACOES.SOMA ? somas : subtracoes;
    for (const base of item.bases) destino[base].push(valor);
  }
  const base = (nome) => subtrair(Decimal.somar(somas[nome]), Decimal.somar(subtracoes[nome]));
  return { baseRG: base(BASES.RG), baseIS: base(BASES.IS), baseSN: base(BASES.SN), avisos };
}
