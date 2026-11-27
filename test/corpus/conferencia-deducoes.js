import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  Decimal,
  ErroSerializacao,
  arredondarInterno,
  dividirPorCem,
  formatarAliquota,
  formatarMoeda,
  formatarQuantidade,
  serializarMoeda,
} from '../../src/numerico/index.js';

/**
 * Interpretador dos passos de dedução manual do corpus. Cada passo declara uma operação
 * sobre decimais exatos (operandos em texto ou referências "$id" a passos anteriores) e o
 * resultado esperado em texto. A conferência recalcula tudo com o módulo numérico, sem
 * consultar o texto esperado.
 */

const PREFIXO_REFERENCIA = '$';
const PREFIXO_ERRO = 'ERRO:';
const AVISO_CALCULOS_SIMULADOS = '6';
const AVISO_ALIQUOTAS_FICTICIAS = '5';
const SEM_AVISO = 'nenhum';
const CSTS_ALIQUOTAS_FICTICIAS = new Set(['010', '220', '221']);

const contarDigitos = (decimal) => String(decimal.valorNaoEscalado < 0n ? -decimal.valorNaoEscalado : decimal.valorNaoEscalado).length;
const textoDe = (decimal) => decimal.paraTextoPlano();
const logico = (valor) => (valor ? 'verdadeiro' : 'falso');

function resolver(operando, resultados) {
  if (typeof operando === 'string' && operando.startsWith(PREFIXO_REFERENCIA)) {
    const id = operando.slice(PREFIXO_REFERENCIA.length);
    if (!resultados.has(id)) {
      throw new Error(`Referência a passo inexistente: ${id}`);
    }
    const valor = resultados.get(id);
    return typeof valor === 'string' ? Decimal.de(valor) : valor;
  }
  return Decimal.de(String(operando));
}

/** Meio para cima, usado apenas para mostrar onde o empate para o par difere (valores não negativos). */
function meioParaCima(valor, escala) {
  const deslocado = valor.multiplicar(Decimal.de(10n ** BigInt(escala))).somar('0.5');
  return new Decimal(deslocado.paraInteiro(), 0).dividirComEscala(Decimal.de(10n ** BigInt(escala)), escala);
}

/** Expansão decimal exata do número de ponto flutuante binário mais próximo de um decimal. */
function expansaoBinariaExata(decimal) {
  const alvo = Number(textoDe(decimal));
  const visao = new DataView(new ArrayBuffer(8));
  visao.setFloat64(0, alvo);
  const bits = visao.getBigUint64(0);
  const expoente = Number((bits >> 52n) & 0x7ffn);
  const fracao = bits & ((1n << 52n) - 1n);
  const mantissa = expoente === 0 ? fracao : fracao | (1n << 52n);
  const potenciaDeDois = (expoente === 0 ? 1 : expoente) - 1075;
  if (potenciaDeDois >= 0) {
    return (mantissa << BigInt(potenciaDeDois)).toString();
  }
  const casas = -potenciaDeDois;
  const inteiro = mantissa * 5n ** BigInt(casas);
  return new Decimal(inteiro, casas).removerZerosDireita().paraTextoPlano();
}

function avisoDadosSimulados(data, csts) {
  if (data > '2026-12-31') {
    return AVISO_CALCULOS_SIMULADOS;
  }
  if (data > '2025-12-31' && csts.some((cst) => CSTS_ALIQUOTAS_FICTICIAS.has(cst))) {
    return AVISO_ALIQUOTAS_FICTICIAS;
  }
  return SEM_AVISO;
}

function avisosAlcancaveis() {
  const alcancados = new Set();
  const conjuntosDeCst = [[], ['000'], ['010'], ['220'], ['221'], ['550', '200']];
  const fim = Date.UTC(2035, 0, 1);
  for (let instante = Date.UTC(2025, 0, 1); instante < fim; instante += 86_400_000) {
    const data = new Date(instante).toISOString().slice(0, 10);
    for (const csts of conjuntosDeCst) {
      alcancados.add(avisoDadosSimulados(data, csts));
    }
  }
  return [...alcancados].sort().join(',');
}

function candidatas(tabela, ncm, comExcecaoB) {
  const vigentes = tabela.aliquotas.filter((linha) => ncm.startsWith(linha.codigo));
  return vigentes.filter((linha) => {
    const excecoes = tabela.excecoes.filter((excecao) => excecao.aliquota === linha.id);
    const excluidaPorA = excecoes.some((excecao) => ncm.startsWith(excecao.codigo));
    const excluidaPorB = comExcecaoB && excecoes.some((excecao) => linha.codigo.startsWith(excecao.codigo));
    return !excluidaPorA && !excluidaPorB;
  });
}

function aliquotaPorPrefixo(tabela, ncm, comExcecaoB = true) {
  if (!tabela.ncms.includes(ncm)) {
    return SEM_AVISO;
  }
  const escolhidas = candidatas(tabela, ncm, comExcecaoB).sort((a, b) => b.codigo.length - a.codigo.length);
  return escolhidas.length === 0 ? SEM_AVISO : escolhidas[0].valor;
}

function excecaoBRedundante(tabela) {
  const codigos = ['87', '8703', '870321', '87032100', '87032190', '87032200', '8704'];
  return codigos.every(
    (ncm) => aliquotaPorPrefixo(tabela, ncm, true) === aliquotaPorPrefixo(tabela, ncm, false),
  );
}

function lerJson(raizOficial, caminho) {
  return JSON.parse(readFileSync(join(raizOficial, caminho), 'utf8'));
}

function coberturaDaRegressao(raizOficial) {
  const entrada = lerJson(raizOficial, 'src/test/resources/entradas/calculoscorretos/varios_itens/Teste_Varios_Itens.json');
  const classificacoes = new Set();
  for (const item of entrada.itens) {
    classificacoes.add(item.cClassTrib);
    if (item.tributacaoRegular) {
      classificacoes.add(item.tributacaoRegular.cClassTrib);
    }
  }
  return String(classificacoes.size);
}

function somaExibidaDoGabarito(raizOficial) {
  const saida = lerJson(raizOficial, 'src/test/resources/saidas/Teste_Varios_Itens.json');
  let soma = Decimal.ZERO;
  for (const objeto of saida.objetos) {
    const cbs = objeto.tribCalc.IBSCBS?.gIBSCBS?.gCBS;
    if (cbs) {
      soma = soma.somar(cbs.vCBS);
    }
  }
  return textoDe(soma);
}

function executarOperacao(passo, resultados, contexto, caso) {
  const argumentos = (passo.args ?? []).map((operando) => resolver(operando, resultados));
  const [a, b] = argumentos;
  const parametros = passo.parametros ?? {};
  switch (passo.op) {
    case 'ler': return a;
    case 'somar': return a.somar(b);
    case 'subtrair': return a.subtrair(b);
    case 'multiplicar': return a.multiplicar(b);
    case 'arredondar': return a.arredondar(parametros.escala);
    case 'arredondar_interno': return arredondarInterno(a);
    case 'dividir_por_cem': return dividirPorCem(a);
    case 'dividir_34': return a.dividir(b);
    case 'deslocar_virgula': return a.deslocarVirgulaDireita(parametros.casas);
    case 'piso_zero': return a.sinal() < 0 ? Decimal.ZERO : a;
    case 'meio_para_cima': return meioParaCima(a, parametros.escala);
    case 'moeda': return formatarMoeda(a);
    case 'aliquota': return formatarAliquota(a);
    case 'quantidade': return formatarQuantidade(a);
    case 'texto_bigdecimal': return a.paraTexto();
    case 'digitos': return String(contarDigitos(a));
    case 'numero_binario': return textoDe(Decimal.de(Number(textoDe(a))));
    case 'expansao_binaria_exata': return expansaoBinariaExata(a);
    case 'igual': return logico(a.igual(b));
    case 'serializar_moeda': return serializarMoedaOuErro(a);
    case 'aviso_dados_simulados': return avisoDadosSimulados(parametros.data, parametros.csts);
    case 'avisos_alcancaveis': return avisosAlcancaveis();
    case 'aliquota_por_prefixo': return aliquotaPorPrefixo(caso.entrada.tabela, parametros.ncm);
    case 'excecao_b_redundante': return logico(excecaoBRedundante(caso.entrada.tabela));
    case 'cobertura_regressao': return coberturaDaRegressao(contexto.raizOficial);
    case 'soma_exibida_gabarito': return somaExibidaDoGabarito(contexto.raizOficial);
    default: throw new Error(`Operação desconhecida: ${passo.op}`);
  }
}

function serializarMoedaOuErro(valor) {
  try {
    return serializarMoeda(valor);
  } catch (erro) {
    if (erro instanceof ErroSerializacao) {
      return `${PREFIXO_ERRO}ErroSerializacao`;
    }
    throw erro;
  }
}

const OPERACOES_QUE_PRECISAM_DOS_ARQUIVOS_OFICIAIS = new Set(['cobertura_regressao', 'soma_exibida_gabarito']);

export function exigeArquivosOficiais(caso) {
  return caso.passos.some((passo) => OPERACOES_QUE_PRECISAM_DOS_ARQUIVOS_OFICIAIS.has(passo.op));
}

/** Recalcula os passos executáveis de um caso e devolve o texto calculado de cada um. */
export function calcularCaso(caso, contexto = {}) {
  const resultados = new Map();
  const calculados = [];
  for (const passo of caso.passos) {
    if (!passo.op) {
      continue;
    }
    const resultado = executarOperacao(passo, resultados, contexto, caso);
    resultados.set(passo.id, resultado);
    calculados.push({ id: passo.id, calculado: typeof resultado === 'string' ? resultado : textoDe(resultado) });
  }
  return calculados;
}

/** Compara o recálculo com o esperado de cada passo executável. */
export function conferirCaso(caso, contexto = {}) {
  const esperados = new Map(caso.passos.filter((passo) => passo.op).map((passo) => [passo.id, passo.esperado]));
  const divergencias = [];
  for (const { id, calculado } of calcularCaso(caso, contexto)) {
    if (calculado !== esperados.get(id)) {
      divergencias.push({ passo: id, esperado: esperados.get(id), calculado });
    }
  }
  return { passos_conferidos: esperados.size, divergencias };
}
