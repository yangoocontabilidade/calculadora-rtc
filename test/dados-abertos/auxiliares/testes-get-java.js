/*
 * Extrai, dos testes de controlador de dados abertos do projeto oficial, as requisições GET e as
 * expectativas de cada método. Reconhece constantes, concatenação de texto, variáveis de URL,
 * `param`, método auxiliar que devolve `ResultActions`, testes parametrizados por `@MethodSource`
 * e os comparadores usados nesses arquivos. O método com construção não reconhecida é devolvido
 * como não extraído, com o motivo.
 */

const dividirLinhas = (texto) => texto.split(/\r?\n/);

/** Constantes `static final` do arquivo, avaliadas como texto. */
function lerConstantes(fonte) {
  const constantes = new Map();
  for (const linha of dividirLinhas(fonte)) {
    const m = /static final \w+ (\w+) = (.+);\s*(\/\/.*)?$/.exec(linha.trim());
    if (!m) continue;
    const valor = avaliarConstante(m[2], constantes);
    if (valor !== undefined) constantes.set(m[1], valor);
  }
  return constantes;
}

function avaliarConstante(expressao, constantes) {
  let m;
  if ((m = /^"([^"]*)"$/.exec(expressao))) return m[1];
  if ((m = /^(-?\d+)L?$/.exec(expressao))) return m[1];
  if ((m = /^LocalDate\.parse\("([^"]+)"\)$/.exec(expressao))) return m[1];
  if ((m = /^LocalDate\.of\((\d+),\s*(\d+),\s*(\d+)\)(?:\.format\(DateTimeFormatter\.ISO_LOCAL_DATE\))?$/.exec(expressao))) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  if ((m = /^(\w+)\.format\(DateTimeFormatter\.ISO_LOCAL_DATE\)$/.exec(expressao))) return constantes.get(m[1]);
  return undefined;
}

/** Divide uma lista de argumentos Java no nível de topo (vírgulas fora de parênteses e aspas). */
function dividirArgumentos(texto) {
  const partes = [];
  let profundidade = 0;
  let emTexto = false;
  let atual = '';
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i];
    if (c === '"' && texto[i - 1] !== '\\') emTexto = !emTexto;
    if (!emTexto && (c === '(' || c === '[' || c === '{')) profundidade += 1;
    if (!emTexto && (c === ')' || c === ']' || c === '}')) profundidade -= 1;
    if (!emTexto && profundidade === 0 && c === ',') {
      partes.push(atual.trim());
      atual = '';
    } else {
      atual += c;
    }
  }
  if (atual.trim() !== '') partes.push(atual.trim());
  return partes;
}

/** Conteúdo entre o parêntese que abre em `inicio` e o que o fecha. */
function entreParenteses(texto, inicio) {
  let profundidade = 0;
  let emTexto = false;
  for (let i = inicio; i < texto.length; i += 1) {
    const c = texto[i];
    if (c === '"' && texto[i - 1] !== '\\') emTexto = !emTexto;
    if (emTexto) continue;
    if (c === '(') profundidade += 1;
    if (c === ')') {
      profundidade -= 1;
      if (profundidade === 0) return { conteudo: texto.slice(inicio + 1, i), fim: i };
    }
  }
  throw new Error('parêntese sem fechamento');
}

/** Avalia uma expressão de texto: literais, nomes e concatenação com `+`. */
function avaliar(expressao, nomes) {
  const partes = expressao.split(/\s*\+\s*(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  return partes
    .map((parte) => {
      const p = parte.trim();
      let m;
      if ((m = /^"((?:[^"\\]|\\.)*)"$/.exec(p))) return m[1];
      if ((m = /^String\.valueOf\((.+)\)$/.exec(p))) return avaliar(m[1], nomes);
      if (/^-?\d+L?$/.test(p)) return p.replace(/L$/, '');
      if (p === 'true' || p === 'false') return p;
      if (nomes.has(p)) return nomes.get(p);
      throw new Error(`expressão não reconhecida: ${p}`);
    })
    .join('');
}

function valorLiteral(expressao, nomes) {
  const p = expressao.trim();
  if (p === 'true' || p === 'false') return p === 'true';
  if (/^-?\d+(\.\d+)?L?$/.test(p)) return Number(p.replace(/L$/, ''));
  if (nomes.has(p)) {
    const valor = nomes.get(p);
    return valor === 'true' || valor === 'false' ? valor === 'true' : valor;
  }
  return avaliar(p, nomes);
}

/** Comparador Hamcrest como função sobre o valor obtido. */
function comparador(expressao, nomes) {
  const m = /^(\w+)\((.*)\)$/s.exec(expressao.trim());
  if (!m) throw new Error(`comparador não reconhecido: ${expressao}`);
  const [, nome, argumentos] = m;
  const args = dividirArgumentos(argumentos);
  switch (nome) {
    case 'notNullValue':
      return { descricao: 'notNullValue', testar: (v) => v !== null && v !== undefined };
    case 'is': {
      if (/^\w+\(/.test(args[0])) return comparador(args[0], nomes);
      const esperado = valorLiteral(args[0], nomes);
      return { descricao: `is(${JSON.stringify(esperado)})`, testar: (v) => iguais(v, esperado) };
    }
    case 'not': {
      const interno = comparador(args[0], nomes);
      return { descricao: `not(${interno.descricao})`, testar: (v) => !interno.testar(v) };
    }
    case 'greaterThan':
      return { descricao: expressao, testar: (v) => Number(v) > Number(args[0]) };
    case 'greaterThanOrEqualTo':
      return { descricao: expressao, testar: (v) => Number(v) >= Number(args[0]) };
    case 'hasSize':
      return { descricao: expressao, testar: (v) => Array.isArray(v) && v.length === Number(args[0]) };
    case 'hasItem': {
      const esperado = valorLiteral(args[0], nomes);
      return { descricao: `hasItem(${JSON.stringify(esperado)})`, testar: (v) => Array.isArray(v) && v.some((item) => iguais(item, esperado)) };
    }
    case 'everyItem': {
      const interno = comparador(args[0], nomes);
      return { descricao: `everyItem(${interno.descricao})`, testar: (v) => Array.isArray(v) && v.every((item) => interno.testar(item)) };
    }
    case 'containsString': {
      const trecho = valorLiteral(args[0], nomes);
      return { descricao: expressao, testar: (v) => typeof v === 'string' && v.includes(trecho) };
    }
    case 'matchesPattern': {
      const padrao = new RegExp(`^(?:${valorLiteral(args[0], nomes).replace(/\\\\/g, '\\')})$`);
      return { descricao: expressao, testar: (v) => typeof v === 'string' && padrao.test(v) };
    }
    default:
      throw new Error(`comparador não reconhecido: ${nome}`);
  }
}

/** Igualdade de valores JSON como o JsonPath e o Hamcrest a fazem: número pelo valor. */
function iguais(obtido, esperado) {
  if (typeof esperado === 'number') return obtido !== null && obtido !== undefined && Number(String(obtido)) === esperado;
  return obtido === esperado;
}

function lerExpectativas(cadeia, nomes) {
  const expectativas = [];
  let indice = 0;
  while ((indice = cadeia.indexOf('.andExpect(', indice)) !== -1) {
    const { conteudo, fim } = entreParenteses(cadeia, indice + '.andExpect'.length);
    indice = fim;
    let m;
    if ((m = /^status\(\)\.(\w+)\(\)$/.exec(conteudo.trim()))) {
      expectativas.push({ tipo: 'status', verificacao: m[1] });
      continue;
    }
    if ((m = /^jsonPath\("([^"]+)"\)\.(\w+)\((.*)\)$/s.exec(conteudo.trim()))) {
      const [, caminho, verificacao, argumento] = m;
      const ehComparador = /^\w+\(/.test(argumento.trim()) && !/^String\.valueOf/.test(argumento.trim());
      expectativas.push({
        tipo: 'jsonPath',
        caminho,
        verificacao,
        ...(argumento.trim() === ''
          ? {}
          : ehComparador
            ? { comparador: comparador(argumento, nomes) }
            : { valor: valorLiteral(argumento, nomes) }),
      });
      continue;
    }
    if ((m = /^jsonPath\("([^"]+)",\s*(.+)\)$/s.exec(conteudo.trim()))) {
      expectativas.push({ tipo: 'jsonPath', caminho: m[1], verificacao: 'matcher', comparador: comparador(m[2], nomes) });
      continue;
    }
    throw new Error(`expectativa não reconhecida: ${conteudo.trim()}`);
  }
  return expectativas;
}

/** Requisição de `get(...)` seguida de `.param(...)`. */
function lerRequisicao(chamada, nomes) {
  const inicio = chamada.indexOf('get(');
  const { conteudo, fim } = entreParenteses(chamada, inicio + 3);
  const [modelo, ...variaveis] = dividirArgumentos(conteudo);
  let caminho = avaliar(modelo, nomes);
  for (const variavel of variaveis) caminho = caminho.replace(/\{\w+}/, encodeURIComponent(avaliar(variavel, nomes)));
  const parametros = {};
  const resto = chamada.slice(fim);
  let indice = 0;
  while ((indice = resto.indexOf('.param(', indice)) !== -1) {
    const { conteudo: args, fim: fimParam } = entreParenteses(resto, indice + '.param'.length);
    const [nome, valor] = dividirArgumentos(args);
    parametros[avaliar(nome, nomes)] = avaliar(valor, nomes);
    indice = fimParam;
  }
  return { caminho, parametros };
}

function metodos(fonte) {
  const resultado = [];
  const padrao =
    /((?:@\w+(?:\((?:[^()"]|"(?:[^"\\]|\\.)*")*\))?\s*)*)(?:public |private |protected )?(?:static )?([\w<>]+) (\w+)\(([^)]*)\)\s*(?:throws [\w, ]+)?\s*\{/g;
  let m;
  while ((m = padrao.exec(fonte))) {
    const abre = m.index + m[0].length - 1;
    let profundidade = 0;
    let fim = abre;
    for (let i = abre; i < fonte.length; i += 1) {
      if (fonte[i] === '{') profundidade += 1;
      if (fonte[i] === '}') {
        profundidade -= 1;
        if (profundidade === 0) {
          fim = i;
          break;
        }
      }
    }
    resultado.push({ anotacoes: m[1], tipo: m[2], nome: m[3], parametros: m[4], corpo: fonte.slice(abre + 1, fim) });
  }
  return resultado;
}

const nomesDosParametros = (assinatura) =>
  assinatura
    .split(',')
    .map((p) => p.trim().split(/\s+/).at(-1))
    .filter(Boolean);

/** Linhas de `Arguments.of(...)` de um `@MethodSource`. */
function linhasDaFonte(fonte, nome, constantes) {
  const metodo = metodos(fonte).find((candidato) => candidato.nome === nome);
  if (!metodo) throw new Error(`fonte de parâmetros não encontrada: ${nome}`);
  return [...metodo.corpo.matchAll(/Arguments\.of\(([^)]*)\)/g)].map(([, args]) =>
    dividirArgumentos(args).map((arg) => avaliar(arg, constantes)),
  );
}

/**
 * @param {string} fonte
 * @returns {{ casos: { metodo: string, caminho: string, parametros: object, expectativas: object[] }[],
 *   naoExtraidos: { metodo: string, motivo: string }[] }}
 */
export function extrairCasosGet(fonte) {
  const constantes = lerConstantes(fonte);
  const todos = metodos(fonte);
  const auxiliares = todos.filter((m) => m.tipo === 'ResultActions');
  const casos = [];
  const naoExtraidos = [];

  const extrairCorpo = (nome, corpo, nomes) => {
    const chamadaAuxiliar = auxiliares.find((aux) => new RegExp(`\\b${aux.nome}\\(`).test(corpo) && !/perform\(/.test(corpo));
    let requisicao;
    let expectativas;
    if (chamadaAuxiliar) {
      const inicio = corpo.indexOf(`${chamadaAuxiliar.nome}(`);
      const { conteudo, fim } = entreParenteses(corpo, inicio + chamadaAuxiliar.nome.length);
      const internos = new Map(nomes);
      nomesDosParametros(chamadaAuxiliar.parametros).forEach((parametro, i) => internos.set(parametro, avaliar(dividirArgumentos(conteudo)[i], nomes)));
      requisicao = lerRequisicao(chamadaAuxiliar.corpo, internos);
      expectativas = [...lerExpectativas(chamadaAuxiliar.corpo, internos), ...lerExpectativas(corpo.slice(fim), nomes)];
    } else {
      const ocorrencias = corpo.match(/perform\(/g) ?? [];
      if (ocorrencias.length !== 1) throw new Error(`${ocorrencias.length} requisições no método`);
      if (/assert\w*\(|andReturn\(/.test(corpo)) throw new Error('asserção fora da cadeia de expectativas');
      requisicao = lerRequisicao(corpo, nomes);
      expectativas = lerExpectativas(corpo, nomes);
    }
    casos.push({ metodo: nome, ...requisicao, expectativas });
  };

  for (const metodo of todos) {
    const ehTeste = /@Test\b/.test(metodo.anotacoes);
    const ehParametrizado = /@ParameterizedTest\b/.test(metodo.anotacoes);
    if (!ehTeste && !ehParametrizado) continue;
    try {
      if (ehParametrizado) {
        const fonteDeParametros = /@MethodSource\("(\w+)"\)/.exec(metodo.anotacoes)?.[1];
        if (!fonteDeParametros) throw new Error('teste parametrizado sem @MethodSource');
        const nomes = nomesDosParametros(metodo.parametros);
        linhasDaFonte(fonte, fonteDeParametros, constantes).forEach((linha, indice) => {
          const internos = new Map(constantes);
          nomes.forEach((nome, i) => internos.set(nome, linha[i]));
          extrairCorpo(`${metodo.nome}[${indice + 1}]`, metodo.corpo, internos);
        });
      } else {
        extrairCorpo(metodo.nome, metodo.corpo, constantes);
      }
    } catch (erro) {
      naoExtraidos.push({ metodo: metodo.nome, motivo: erro.message });
    }
  }
  const declarados = (fonte.match(/@(?:Test|ParameterizedTest)(?![\w])/g) ?? []).length;
  const lidos = todos.filter((m) => /@(?:Test|ParameterizedTest)(?![\w])/.test(m.anotacoes)).length;
  if (declarados !== lidos) throw new Error(`${declarados} métodos de teste declarados, ${lidos} lidos`);
  return { casos, naoExtraidos };
}

/**
 * JSONPath do subconjunto usado nos testes: `$`, `.campo`, `[n]`, `[*]`, `..campo` e `.length()`.
 * Caminho com `[*]` ou `..` devolve lista.
 */
export function lerJsonPath(raiz, caminho) {
  const tokens = caminho.slice(1).match(/\.\.\w+|\.length\(\)|\.\w+|\[\d+]|\[\*]/g) ?? [];
  let valores = [raiz];
  let indefinido = false;
  for (const token of tokens) {
    if (token === '.length()') {
      valores = valores.map((v) => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : undefined));
    } else if (token.startsWith('..')) {
      indefinido = true;
      const nome = token.slice(2);
      const encontrados = [];
      const varrer = (no) => {
        if (Array.isArray(no)) no.forEach(varrer);
        else if (no && typeof no === 'object') {
          if (Object.hasOwn(no, nome)) encontrados.push(no[nome]);
          Object.values(no).forEach(varrer);
        }
      };
      valores.forEach(varrer);
      valores = encontrados;
    } else if (token === '[*]') {
      indefinido = true;
      valores = valores.flatMap((v) => (Array.isArray(v) ? v : []));
    } else if (token.startsWith('[')) {
      valores = valores.map((v) => (Array.isArray(v) ? v[Number(token.slice(1, -1))] : undefined));
    } else {
      valores = valores.map((v) => (v && typeof v === 'object' && !Array.isArray(v) ? v[token.slice(1)] : undefined));
    }
  }
  return indefinido ? valores : valores[0];
}
