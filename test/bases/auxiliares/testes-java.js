/*
 * Extrai, dos testes de controlador do projeto oficial, a entrada que cada método envia e as
 * expectativas que ele declara. Reconhece só as construções usadas nesses arquivos: atribuição
 * por setters (`input.setValorBem(new BigDecimal("100.00"))`), montagem com `ObjectNode`
 * (`put`, `set`, `addObject`) e bloco de texto JSON. Uma linha não reconhecida que pareça montar
 * a entrada faz a extração falhar.
 */

const METODO = /@Test[\s\S]*?void\s+(\w+)\s*\(\)[^{]*\{([\s\S]*?)\r?\n {4}\}/g;

const primeiraMinuscula = (nome) => nome[0].toLowerCase() + nome.slice(1);

function valorDoPut(literal) {
  if (literal.startsWith('"')) return literal.slice(1, -1);
  if (literal === 'true' || literal === 'false') return literal === 'true';
  return literal;
}

function montarEntrada(corpo, nomeDoMetodo) {
  const blocoDeTexto = /"""\s*\n([\s\S]*?)"""/.exec(corpo);
  if (blocoDeTexto) return { texto: blocoDeTexto[1] };
  const literalDeTexto = /String \w+ = "((?:[^"\\]|\\.)*)";/.exec(corpo);
  if (literalDeTexto) return { texto: literalDeTexto[1].replace(/\\(.)/g, '$1') };

  const nos = new Map();
  let raiz = null;
  for (const linhaBruta of corpo.split(/\r?\n/)) {
    const linha = linhaBruta.replace(/;\s*\/\/.*$/, ';').trim();
    let m;
    if ((m = /^\w+ (\w+) = new \w+Input\(\);$/.exec(linha))) {
      raiz = {};
      nos.set(m[1], raiz);
    } else if ((m = /^(\w+)\.set(\w+)\(new (?:java\.math\.)?BigDecimal\("([^"]+)"\)\);$/.exec(linha))) {
      nos.get(m[1])[primeiraMinuscula(m[2])] = m[3];
    } else if ((m = /^(\w+)\.set(\w+)\((-?\d+)\);$/.exec(linha))) {
      nos.get(m[1])[primeiraMinuscula(m[2])] = m[3];
    } else if ((m = /^ObjectNode (\w+) = objectMapper\.createObjectNode\(\);$/.exec(linha))) {
      nos.set(m[1], {});
      if (m[1] === 'input') raiz = nos.get('input');
    } else if ((m = /^ArrayNode (\w+) = objectMapper\.createArrayNode\(\);$/.exec(linha))) {
      nos.set(m[1], []);
    } else if ((m = /^ObjectNode (\w+) = (\w+)\.addObject\(\);$/.exec(linha))) {
      const novo = {};
      nos.get(m[2]).push(novo);
      nos.set(m[1], novo);
    } else if ((m = /^(\w+)\.put\("(\w+)", ("[^"]*"|-?[\d.]+|true|false)\);$/.exec(linha))) {
      nos.get(m[1])[m[2]] = valorDoPut(m[3]);
    } else if ((m = /^(\w+)\.set\("(\w+)", (\w+)\);$/.exec(linha))) {
      nos.get(m[1])[m[2]] = nos.get(m[3]);
    } else if (/^(\w+)\.(set|put)\w*\(/.test(linha)) {
      throw new Error(`${nomeDoMetodo}: construção não reconhecida: ${linha}`);
    }
  }
  if (raiz === null) throw new Error(`${nomeDoMetodo}: entrada não encontrada`);
  return { objeto: raiz };
}

function extrairExpectativas(corpo) {
  const expectativas = [];
  for (const [, tipo] of corpo.matchAll(/status\(\)\.(\w+)\(\)/g)) expectativas.push({ tipo: 'status', valor: tipo });
  for (const [, caminho, verificacao, argumento] of corpo.matchAll(/jsonPath\("([^"]+)"\)\.(\w+)\(([^)]*)\)/g)) {
    expectativas.push({ tipo: 'jsonPath', caminho, verificacao, argumento: argumento === '' ? null : valorDoPut(argumento) });
  }
  return expectativas;
}

/**
 * @param {string} fonte código do arquivo de teste
 * @returns {{ metodo: string, rota: string, entrada: { objeto?: object, texto?: string }, expectativas: object[] }[]}
 */
export function extrairCasos(fonte) {
  return [...fonte.matchAll(METODO)].map(([, metodo, corpo]) => {
    const rota = /post\("([^"]+)"\)/.exec(corpo)?.[1];
    if (rota === undefined) throw new Error(`${metodo}: rota não encontrada`);
    return { metodo, rota, entrada: montarEntrada(corpo, metodo), expectativas: extrairExpectativas(corpo) };
  });
}
