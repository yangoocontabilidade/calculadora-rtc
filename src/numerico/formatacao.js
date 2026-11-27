const ESCALA_MOEDA = 2;
const ESCALA_ALIQUOTA_MAXIMA = 4;
const ESCALA_ALIQUOTA_MINIMA = 2;
const ESCALA_QUANTIDADE = 4;

/**
 * Falha ao escrever um campo da resposta. `excecao` guarda o tipo lançado pelo original:
 * `IllegalArgumentException` nos números e `IOException` nos códigos e unidades.
 */
export class ErroSerializacao extends Error {
  constructor(mensagem, excecao = 'IllegalArgumentException') {
    super(mensagem);
    this.name = 'ErroSerializacao';
    this.excecao = excecao;
  }
}

/** Moeda: duas casas, empate para o par. */
export function formatarMoeda(valor) {
  return valor.arredondar(ESCALA_MOEDA).paraTextoPlano();
}

/** Alíquota: até quatro casas, sem zeros à direita e com no mínimo duas. */
export function formatarAliquota(valor) {
  let resultado = valor.arredondar(ESCALA_ALIQUOTA_MAXIMA).removerZerosDireita();
  if (resultado.escala < ESCALA_ALIQUOTA_MINIMA) {
    resultado = resultado.arredondar(ESCALA_ALIQUOTA_MINIMA);
  }
  return resultado.paraTextoPlano();
}

/** Quantidade: inteiro quando não há parte fracionária, senão quatro casas. */
export function formatarQuantidade(valor) {
  if (valor.removerZerosDireita().escala <= 0) {
    return valor.paraInteiro().toString();
  }
  return valor.arredondar(ESCALA_QUANTIDADE).paraTextoPlano();
}

function serializador(tipo, formatar) {
  return (valor) => {
    if (valor === null || valor === undefined) {
      return null;
    }
    if (valor.sinal() < 0) {
      throw new ErroSerializacao(`Números negativos não são permitidos para ${tipo}`);
    }
    return formatar(valor);
  };
}

/** Saída de campos monetários (TDec1302). Ausente vira null; negativo é rejeitado antes de arredondar. */
export const serializarMoeda = serializador('TDec1302', formatarMoeda);

/** Saída de alíquotas e percentuais (TDec_0302_04). */
export const serializarAliquota = serializador('TDec_0302_04', formatarAliquota);

/** Saída de quantidades (TDec_1104OpRTC). */
export const serializarQuantidade = serializador('TDec_1104OpRTC', formatarQuantidade);
