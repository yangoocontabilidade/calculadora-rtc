import { Decimal } from '../numerico/index.js';
import { criarErro } from '../erros/index.js';

/*
 * Bases de cálculo diretas: Imposto Seletivo e CBS/IBS sobre mercadorias e base simples de NFS-e.
 * Cada uma soma os valores que integram a base e subtrai os que não integram, sem arredondamento:
 * a escala do resultado é a maior escala dos valores. Os campos chegam já com o padrão zero
 * aplicado; um campo explicitamente nulo interrompe o cálculo como no original.
 */

const campoInvalido = (mensagem) => criarErro('CampoInvalidoException', { mensagem });

function exigirValores(entrada, campos) {
  for (const campo of campos) {
    if (!(entrada[campo] instanceof Decimal)) {
      throw new TypeError(`Valor nulo no campo ${campo}`);
    }
  }
}

function validarAnoDeInicio(ano, anoDeInicio, mensagem) {
  if (ano < anoDeInicio) throw campoInvalido(mensagem);
}

/**
 * A partir do ano de extinção, os campos rotulados não podem ter valor diferente de zero. Os
 * rótulos informados aparecem em ordem alfabética.
 * @param {[string, Decimal][]} campos pares de rótulo e valor
 */
function validarCamposExtintos(campos, ano, anoDeExtincao) {
  if (ano < anoDeExtincao) return;
  const informados = campos
    .filter(([, valor]) => !valor.ehZero())
    .map(([rotulo]) => rotulo)
    .sort()
    .join(', ');
  if (informados !== '') {
    throw campoInvalido(`Os seguintes campos não podem ser informados a partir de ${anoDeExtincao}: ${informados}`);
  }
}

/** Soma encadeada a partir do primeiro campo, como o original; a escala é a maior das parcelas. */
function somarCampos(entrada, campos) {
  const [primeiro, ...demais] = campos;
  return demais.reduce((total, campo) => total.somar(entrada[campo]), entrada[primeiro]);
}

const MENSAGEM_BASE_NEGATIVA_MERCADORIAS =
  'Base de cálculo não pode ser negativa. A soma dos valores que não integram a base é maior que a soma dos valores que integram a base.';
const MENSAGEM_BASE_NEGATIVA_NFSE =
  'Base de cálculo não pode ser negativa. Valores que não integram a base são maiores que o valor do serviço.';

function baseNaoNegativa(base, mensagem) {
  if (base.sinal() < 0) throw campoInvalido(mensagem);
  return base;
}

const INTEGRAM_IS = ['valorBem', 'ajusteAcrescimos', 'juros', 'multas', 'encargos', 'freteCobrado', 'outrosTributos', 'demaisImportancias'];
const NAO_INTEGRAM_IS = ['cosip', 'ipi', 'descontoIncondicional', 'bonificacao', 'devolucaoVendas', 'icms', 'iss'];

/**
 * Base do Imposto Seletivo sobre mercadorias.
 * @param {Record<string, any>} entrada campos já convertidos, com `anoFatoGerador`
 * @returns {{ baseCalculo: Decimal }}
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException
 */
export function calcularBaseImpostoSeletivoMercadorias(entrada) {
  const ano = entrada.anoFatoGerador;
  validarAnoDeInicio(ano, 2027, 'Para IS, o ano do fato gerador deve ser 2027 ou superior');
  exigirValores(entrada, ['icms', 'iss']);
  validarCamposExtintos([['ICMS', entrada.icms], ['ISS', entrada.iss]], ano, 2033);
  exigirValores(entrada, [...INTEGRAM_IS, ...NAO_INTEGRAM_IS]);
  const base = somarCampos(entrada, INTEGRAM_IS).subtrair(somarCampos(entrada, NAO_INTEGRAM_IS));
  return { baseCalculo: baseNaoNegativa(base, MENSAGEM_BASE_NEGATIVA_MERCADORIAS) };
}

const INTEGRAM_CBS_IBS = [
  'valorBem', 'ajusteAcrescimos', 'juros', 'multas', 'encargos', 'frete', 'impostoSeletivo', 'outrosTributos', 'demaisImportancias',
];
const NAO_INTEGRAM_CBS_IBS = [
  'cosip', 'ipi', 'descontoIncondicional', 'pis', 'pisImportacao', 'cofins', 'cofinsImportacao', 'icms', 'iss',
];

/**
 * Base de CBS e IBS sobre mercadorias.
 * @param {Record<string, any>} entrada campos já convertidos, com `anoFatoGerador`
 * @returns {{ baseCalculo: Decimal }}
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException
 */
export function calcularBaseCbsIbsMercadorias(entrada) {
  const ano = entrada.anoFatoGerador;
  validarAnoDeInicio(ano, 2026, 'Para CBS/IBS, o ano do fato gerador deve ser 2026 ou superior');
  exigirValores(entrada, ['pis', 'pisImportacao', 'cofins', 'cofinsImportacao']);
  validarCamposExtintos(
    [
      ['PIS', entrada.pis],
      ['PIS Importação', entrada.pisImportacao],
      ['COFINS', entrada.cofins],
      ['COFINS Importação', entrada.cofinsImportacao],
    ],
    ano,
    2027,
  );
  exigirValores(entrada, ['icms', 'iss']);
  validarCamposExtintos([['ICMS', entrada.icms], ['ISS', entrada.iss]], ano, 2033);
  exigirValores(entrada, [...INTEGRAM_CBS_IBS, ...NAO_INTEGRAM_CBS_IBS]);
  const base = somarCampos(entrada, INTEGRAM_CBS_IBS).subtrair(somarCampos(entrada, NAO_INTEGRAM_CBS_IBS));
  return { baseCalculo: baseNaoNegativa(base, MENSAGEM_BASE_NEGATIVA_MERCADORIAS) };
}

const NAO_INTEGRAM_NFSE = ['descontoIncondicional', 'vCalcReeRepRes', 'vCalcDedRedIBSCBS', 'pis', 'cofins', 'iss'];

/**
 * Base de cálculo simples de NFS-e (período de transição).
 * @param {Record<string, any>} entrada campos já convertidos, com `anoFatoGerador`
 * @returns {{ baseCalculo: Decimal }}
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException
 */
export function calcularBaseNfse(entrada) {
  const ano = entrada.anoFatoGerador;
  validarAnoDeInicio(ano, 2026, 'O ano do fato gerador deve ser 2026 ou superior');
  exigirValores(entrada, ['pis', 'cofins']);
  validarCamposExtintos([['PIS', entrada.pis], ['COFINS', entrada.cofins]], ano, 2027);
  exigirValores(entrada, ['iss']);
  validarCamposExtintos([['ISS', entrada.iss]], ano, 2033);
  exigirValores(entrada, ['valorServico', ...NAO_INTEGRAM_NFSE]);
  const base = entrada.valorServico.subtrair(somarCampos(entrada, NAO_INTEGRAM_NFSE));
  return { baseCalculo: baseNaoNegativa(base, MENSAGEM_BASE_NEGATIVA_NFSE) };
}
