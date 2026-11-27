/**
 * Valores que preenchem os marcadores do texto da memória de cálculo. Os números são exibidos com
 * `paraTexto`, a mesma forma do `BigDecimal.toString` (escala preservada e notação científica, por
 * exemplo `0E-8`), sem política de apresentação: o texto é comparado de forma exata.
 */

/**
 * @typedef {import('../../numerico/index.js').Decimal} Decimal
 *
 * @typedef {object} TextosDaMemoria
 * @property {string | null} norma texto curto da fundamentação legal da classificação
 * @property {string | null} tratamento descrição do tratamento tributário
 */

const ZERO_TEXTUAL = '0';
const VAZIO = '';

const textoOu = (valor, substituto) => (valor === null || valor === undefined ? substituto : valor.paraTexto());
const textoOuVazio = (texto) => texto ?? VAZIO;

function aliquotaAdRemMonofasica(saida) {
  return saida.grupoMonofasia?.tributoMonofasico?.aliquotaAdRem ?? null;
}

/** O diferimento só é exibido quando percentual e valor estão ambos presentes. */
function diferimentoExibido(saida) {
  const grupo = saida.grupoDiferimento;
  if (grupo?.pDif == null || grupo?.vDif == null) return { percentual: ZERO_TEXTUAL, valor: ZERO_TEXTUAL };
  return { percentual: grupo.pDif.paraTexto(), valor: grupo.vDif.paraTexto() };
}

/**
 * Valores da memória de CBS e IBS, lidos da saída do tributo. Ausências viram `0`, exceto norma,
 * tratamento e unidade, que viram texto vazio. A desoneração não é apurada e sai sempre `0`.
 *
 * @param {import('../calculo-tributo.js').SaidaCbsIbs} saida
 * @param {Decimal | null} quantidade
 * @param {string | null} unidade
 * @param {TextosDaMemoria} textos
 * @returns {Readonly<Record<string, string>>}
 */
export function valoresCbsIbs(saida, quantidade, unidade, textos) {
  const diferimento = diferimentoExibido(saida);
  return Object.freeze({
    norma: textoOuVazio(textos.norma),
    tratamento: textoOuVazio(textos.tratamento),
    base_calculo: textoOu(saida.baseCalculo, ZERO_TEXTUAL),
    aliquota_ad_valorem: textoOu(saida.aliquota, ZERO_TEXTUAL),
    aliquota_ad_rem: textoOu(aliquotaAdRemMonofasica(saida), ZERO_TEXTUAL),
    quantidade: textoOu(quantidade, ZERO_TEXTUAL),
    unidade: textoOuVazio(unidade),
    percentual_reducao: textoOu(saida.grupoReducao?.pRedAliq, ZERO_TEXTUAL),
    percentual_diferimento: diferimento.percentual,
    valor_diferimento: diferimento.valor,
    aliquota_desoneracao: ZERO_TEXTUAL,
    montante_desoneracao: ZERO_TEXTUAL,
  });
}

/**
 * Valores da memória do Imposto Seletivo. Ausências viram texto vazio, e os marcadores de redução,
 * diferimento e desoneração não existem aqui, portanto também saem vazios. A base é obrigatória:
 * sem ela a montagem falha, como no original.
 *
 * @param {import('../calculo-imposto-seletivo.js').SaidaImpostoSeletivo} saida
 * @param {Decimal | null} quantidade
 * @param {string | null} unidade
 * @param {TextosDaMemoria} textos
 * @returns {Readonly<Record<string, string>>}
 */
export function valoresImpostoSeletivo(saida, quantidade, unidade, textos) {
  return Object.freeze({
    norma: textoOuVazio(textos.norma),
    tratamento: textoOuVazio(textos.tratamento),
    base_calculo: saida.vBCIS.paraTexto(),
    aliquota_ad_valorem: textoOu(saida.pIS, VAZIO),
    aliquota_ad_rem: textoOu(saida.pISEspec, VAZIO),
    quantidade: textoOu(quantidade, VAZIO),
    unidade: textoOuVazio(unidade),
  });
}
