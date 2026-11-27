import { Decimal, dividirPorCem, formatarMoeda, multiplicar, subtrair } from '../numerico/index.js';
import { criarErro } from '../erros/index.js';

const ANO_EXTINCAO_PIS_COFINS = 2027;
const ANO_EXTINCAO_ISSQN = 2033;

/** Opção pelo Simples Nacional, pelo código. */
export const OPCOES_SIMPLES_NACIONAL = Object.freeze({
  1: 'NAO_OPTANTE',
  2: 'MEI',
  3: 'OPTANTE_ME_EPP',
  4: 'OPTANTE_PENDENTE',
});

/** Regime de apuração de IBS e CBS no Simples Nacional, pelo código. */
export const REGIMES_DE_APURACAO = Object.freeze({
  1: 'IBS_CBS_PELO_SN',
  2: 'CBS_PELO_SN_IBS_REGULAR',
  3: 'AMBOS_REGULARES',
});

/** Situação da operação, pelo nome usado no JSON. */
export const SITUACOES = Object.freeze({ COMUM: 'comum', SALAO_PARCEIRO: 'salaoParceiro', LOCACAO: 'locacao9903' });

/** Tipos de ajuste conhecidos: se repercutem em IBS/CBS, no Simples Nacional e se exigem descrição. */
export const TIPOS_DE_AJUSTE = Object.freeze({
  101: { ibsCbs: true, simplesNacional: false, descricao: false },
  102: { ibsCbs: true, simplesNacional: false, descricao: false },
  103: { ibsCbs: true, simplesNacional: false, descricao: false },
  104: { ibsCbs: true, simplesNacional: false, descricao: false },
  105: { ibsCbs: true, simplesNacional: false, descricao: false },
  199: { ibsCbs: true, simplesNacional: false, descricao: true },
  9: { ibsCbs: false, simplesNacional: true, descricao: false },
});
const CODIGO_OUTROS = '199';

const tipoDoAjuste = (codigo) => (typeof codigo === 'string' && Object.hasOwn(TIPOS_DE_AJUSTE, codigo) ? TIPOS_DE_AJUSTE[codigo] : null);
const zeroSeNulo = (valor) => valor ?? Decimal.ZERO;
const emBranco = (texto) => texto === null || texto === undefined || ![...texto].some((caractere) => caractere > ' ');

const ehOptante = (opcao) => opcao === 'OPTANTE_ME_EPP' || opcao === 'OPTANTE_PENDENTE';
const vedaLocacao = (opcao) => opcao === 'MEI' || opcao === 'OPTANTE_ME_EPP';
const baseSnInaplicavel = (opcao) => opcao === 'NAO_OPTANTE' || opcao === 'MEI';

const erro = (codigo, mensagem) => ({ codigo, mensagem });

function validarNegocio(entrada, erros) {
  const { opSimpNac, regApIBSCBSSN, situacao } = entrada;
  if (ehOptante(opSimpNac) && regApIBSCBSSN === null) {
    erros.push(erro('EXXX-REGAP', 'Campo regApIBSCBSSN obrigatório para optante do Simples Nacional'));
  }
  if (opSimpNac === 'NAO_OPTANTE' && regApIBSCBSSN !== null) {
    erros.push(erro('EXXX-REGAP', 'Campo regApIBSCBSSN proibido para não optante do Simples Nacional'));
  }
  if (vedaLocacao(opSimpNac) && situacao === SITUACOES.LOCACAO) {
    erros.push(erro('EXXX-LOC-SN', 'Locação de imóveis incompatível com optante do Simples Nacional'));
  }
}

/** Documentos aproveitáveis: tipo conhecido e, no tipo 199, descrição preenchida. */
function filtrarDocumentos(documentos, avisos, erros) {
  return documentos.filter((documento) => {
    const tipo = tipoDoAjuste(documento.tpAjusteBC);
    if (tipo === null) {
      avisos.push(`Tipo de ajuste '${documento.tpAjusteBC}' desconhecido: documento ignorado`);
      return false;
    }
    if (tipo.descricao && emBranco(documento.xTpAjusteBC)) {
      erros.push(erro('LEIAUTE-XTP', `Campo xTpAjusteBC obrigatório para tipo de ajuste ${CODIGO_OUTROS}`));
      return false;
    }
    return true;
  });
}

function somarAjustes(documentos, situacao, repercute) {
  if (situacao === SITUACOES.LOCACAO) return Decimal.ZERO;
  return documentos
    .filter((documento) => tipoDoAjuste(documento.tpAjusteBC)[repercute])
    .reduce((total, documento) => total.somar(documento.vAjusteAplic), Decimal.ZERO);
}

function valoresEfetivosDaLocacao(locacao) {
  const fator = dividirPorCem(locacao.pCopropriedade);
  return {
    servico: multiplicar(fator, locacao.vTotOper),
    desconto: multiplicar(fator, locacao.vDescIncondTot),
    ajustes: multiplicar(fator, locacao.somaAjustesLocImoveis),
  };
}

const deduzAte = (ano, anoDeExtincao, valor) => (ano < anoDeExtincao ? zeroSeNulo(valor) : Decimal.ZERO);

const subtrairEmSequencia = (inicial, parcelas) => parcelas.reduce((resultado, parcela) => subtrair(resultado, parcela), inicial);

function calcularBaseRG(entrada, ajustesIbsCbs) {
  const ano = entrada.anoFatoGerador;
  const pis = deduzAte(ano, ANO_EXTINCAO_PIS_COFINS, entrada.vPIS);
  const cofins = deduzAte(ano, ANO_EXTINCAO_PIS_COFINS, entrada.vCOFINS);
  if (entrada.situacao === SITUACOES.LOCACAO) {
    // O subitem 99.03 não tem incidência de ISSQN, que por isso não é deduzido.
    const { servico, desconto, ajustes } = valoresEfetivosDaLocacao(entrada.locacao);
    return subtrairEmSequencia(servico, [desconto, ajustes, pis, cofins]);
  }
  const issqn = deduzAte(ano, ANO_EXTINCAO_ISSQN, entrada.vISSQN);
  return subtrairEmSequencia(zeroSeNulo(entrada.vServ), [zeroSeNulo(entrada.vDescIncond), ajustesIbsCbs, issqn, pis, cofins]);
}

function calcularBaseSN(entrada, ajustesIbsCbs, ajustesProfissionalParceiro) {
  const { opSimpNac, regApIBSCBSSN, situacao } = entrada;
  if (baseSnInaplicavel(opSimpNac) || regApIBSCBSSN === null) return null;
  let base;
  if (situacao === SITUACOES.LOCACAO) {
    const { servico, desconto } = valoresEfetivosDaLocacao(entrada.locacao);
    base = subtrair(servico, desconto);
  } else {
    base = subtrair(zeroSeNulo(entrada.vServ), zeroSeNulo(entrada.vDescIncond));
  }
  base = subtrair(base, ajustesIbsCbs);
  if (situacao === SITUACOES.SALAO_PARCEIRO && regApIBSCBSSN !== 'AMBOS_REGULARES') {
    base = subtrair(base, ajustesProfissionalParceiro);
  }
  return base;
}

function verificarBaseNegativa(base, rotulo, erros) {
  if (base !== null && base.sinal() < 0) {
    erros.push(erro('BASE-NEGATIVA', `Base de cálculo ${rotulo} negativa: ${formatarMoeda(base)}`));
  }
}

/**
 * Base de cálculo unificada de NFS-e (experimental no original). Os problemas de negócio não
 * interrompem o cálculo: vão para a lista de erros da resposta, ao lado dos avisos.
 *
 * @param {object} entrada campos já convertidos: `opSimpNac` e `regApIBSCBSSN` pelo nome, `situacao`
 *   pelo nome do JSON, valores como `Decimal`
 * @returns {{ baseRG: Decimal | null, baseSN: Decimal | null, avisos: string[], erros: { codigo: string, mensagem: string }[] }}
 * @throws {import('../erros/index.js').ErroDominio} CampoInvalidoException quando a locação não traz o grupo `locacao`
 */
export function calcularBaseUnificadaNfse(entrada) {
  const avisos = [];
  const erros = [];
  const documentos = entrada.documentos ?? [];
  const { situacao, opSimpNac } = entrada;

  if (situacao === SITUACOES.LOCACAO && (entrada.locacao === null || entrada.locacao === undefined)) {
    throw criarErro('CampoInvalidoException', { mensagem: 'Campo locacao obrigatório quando situacao é locacao9903' });
  }
  validarNegocio(entrada, erros);
  const validos = filtrarDocumentos(documentos, avisos, erros);

  if (opSimpNac === 'MEI') {
    avisos.push('E1302: Operação MEI: bases de cálculo não aplicáveis');
    if (documentos.length > 0) erros.push(erro('E0436', 'Documentos de ajuste não são permitidos para MEI'));
    return { baseRG: null, baseSN: null, avisos, erros };
  }

  const ajustesIbsCbs = somarAjustes(validos, situacao, 'ibsCbs');
  const ajustesProfissionalParceiro = somarAjustes(validos, situacao, 'simplesNacional');

  const servico = zeroSeNulo(entrada.vServ);
  if (ajustesIbsCbs.sinal() > 0 && ajustesIbsCbs.comparar(servico) >= 0) {
    erros.push(
      erro('E1534', `Soma dos ajustes (${formatarMoeda(ajustesIbsCbs)}) excede ou iguala o valor do serviço (${formatarMoeda(servico)})`),
    );
  }

  if (situacao === SITUACOES.LOCACAO && documentos.length > 0) {
    avisos.push('Documentos de ajuste ignorados em contexto de locação de imóveis');
  }
  if (situacao !== SITUACOES.LOCACAO && entrada.locacao !== null && entrada.locacao !== undefined) {
    avisos.push('Grupo locacao ignorado fora de contexto de locação de imóveis');
  }

  const baseRG = calcularBaseRG(entrada, ajustesIbsCbs);
  const baseSN = calcularBaseSN(entrada, ajustesIbsCbs, ajustesProfissionalParceiro);

  if (opSimpNac === 'OPTANTE_PENDENTE') avisos.push('Optante pendente: cálculo realizado com ressalva');

  const baseRGFinal = baseRG === null ? null : baseRG.arredondar(2);
  const baseSNFinal = baseSN === null ? null : baseSN.arredondar(2);
  verificarBaseNegativa(baseRGFinal, 'RG', erros);
  verificarBaseNegativa(baseSNFinal, 'SN', erros);
  return { baseRG: baseRGFinal, baseSN: baseSNFinal, avisos, erros };
}
