# Uso

## Dados

A entrada principal (`calculadora-rtc`) reúne as funções mais usadas: cálculo da operação, leitura da entrada, resultado em JSON, carga de dados, respostas de erro, XML, pedágio e dados abertos. No Node.js, a opção `dados` é dispensável nela: os dados que acompanham o pacote são carregados na primeira chamada e reaproveitados nas seguintes.

```js
import { calcularOperacao, lerOperacaoJson } from 'calculadora-rtc';

const { resultado } = calcularOperacao(lerOperacaoJson(textoDaRequisicao));
```

Em projetos CommonJS, `require('calculadora-rtc')` também funciona.

As demais funções ficam nos caminhos de cada módulo (`calculadora-rtc/operacao`, `calculadora-rtc/bases` etc.) e recebem os dados na opção `dados`, como nos exemplos abaixo, que supõem:

```js
import { carregarDadosEmbutidos } from 'calculadora-rtc';

const dados = await carregarDadosEmbutidos();
```

`carregarDadosEmbutidos` confere o hash de cada tabela contra o manifesto; a carga automática não confere. As duas só funcionam no Node.js; no navegador, a entrada principal não as inclui. Para usar outra pasta de dados, monte a fonte diretamente:

```js
import { carregarDados, criarRepositorio } from 'calculadora-rtc/dados';
import { criarFonteArquivos } from 'calculadora-rtc/dados/arquivos';

const dados = criarRepositorio(await carregarDados(criarFonteArquivos('./minha-pasta-de-dados')));
```

## Cálculo da operação

```js
import { calcularOperacao, calcularTributosComObservabilidade, lerOperacaoJson } from 'calculadora-rtc/operacao';
import { resultadoParaJson, resultadoComObservabilidadeParaJson } from 'calculadora-rtc/contrato';
import { paraRespostaDeErro } from 'calculadora-rtc/erros';

const entrada = lerOperacaoJson(textoDaRequisicao);

try {
  const { resultado, aliquotasAplicadas, avisoDadosSimulados } = calcularOperacao(entrada, { dados });
  // responder é a função de resposta do seu servidor HTTP
  responder(200, resultadoParaJson(resultado), { 'x-warning-dados-simulados': avisoDadosSimulados });
} catch (erro) {
  const corpo = paraRespostaDeErro(erro, { baseUrl: 'https://minha-api', instante: new Date() });
  responder(corpo.status, JSON.stringify(corpo));
}

// Um erro por item, sem interromper a operação:
const observado = calcularTributosComObservabilidade(entrada, { dados, baseUrl: 'https://minha-api' });
// O mesmo, com o aviso de dados simulados: calcularOperacaoComObservabilidade(entrada, { dados, baseUrl })
```

`aliquotasAplicadas` traz, por item, a alíquota usada em cada tributo, com situação, fundamentação e fonte (ver [contrato.md](contrato.md#alíquotas-aplicadas)).

Opções do cálculo:

| Opção | Efeito |
|---|---|
| `ibsHabilitado` | Calcula o IBS mesmo sem NBS nem alíquota nominal; padrão verdadeiro, como na configuração local do original |
| `montarMemoria` | `null` desliga a memória de cálculo; uma função substitui o texto padrão |
| `validador` | `null` desliga a validação de estrutura; `criarValidadorDeEstrutura({ mensagens })` troca os textos |

## Alíquotas próprias e simulações

Sem `aliquotasNominais`, a calculadora usa as alíquotas embutidas. Para simular outro cenário, informe só os componentes que mudam:

```js
const cenario = lerOperacaoJson(JSON.stringify({
  id: 'cenario', versao: '1', dhFatoGerador: '2030-06-01T10:00:00-03:00', municipio: 4314902, uf: 'RS',
  itens: [{ numero: 1, cst: '000', cClassTrib: '000001', baseCalculo: 1000, aliquotasNominais: { cbs: '10.5' } }],
}));
const { aliquotasAplicadas: aplicadas } = calcularOperacao(cenario, { dados });
// aplicadas[0].cbs.situacao === 'INFORMADA'; aplicadas[0].ibsEstadual.situacao === 'PROJECAO'
```

## Combustíveis

```js
const combustivel = lerOperacaoJson(JSON.stringify({
  id: 'combustivel', versao: '1', dhFatoGerador: '2027-03-10T10:00:00-03:00', municipio: 4314902, uf: 'RS',
  itens: [{
    numero: 1, ncm: '27101259', cst: '620', cClassTrib: '620002', baseCalculo: 6000, quantidade: 1000, unidade: 'L',
    combustivel: { codigo: 'GASOLINA', percentualBiocombustivel: '30' },
  }],
}));
const { resultado: mono } = calcularOperacao(combustivel, { dados });
// gIBSCBSMono: CBS de 792,50 sobre a gasolina e retenção de 82,37 sobre o etanol anidro; IBS de 6,00
```

## Bases de cálculo

```js
import {
  calcularBaseUnificada,
  calcularBaseIsMercadorias,
  calcularBaseCbsIbsMercadoriasDaEntrada,
  calcularBaseNfseDaEntrada,
  calcularBaseUnificadaNfseDaEntrada,
} from 'calculadora-rtc/bases';
import { paraJsonComDecimais } from 'calculadora-rtc/contrato';

const nfe = calcularBaseUnificada({ anoFatoGerador: 2027, tipoDocumento: 55, natureza: 'bem', vProd: '1000.00', vFrete: '50.00', vDesc: '50.00' });
paraJsonComDecimais(nfe); // {"baseRG":1000.00000000,"baseIS":1000.00000000,"baseSN":1000.00000000,"avisos":[]}

const nfse = calcularBaseUnificadaNfseDaEntrada({ anoFatoGerador: 2026, opSimpNac: 3, regApIBSCBSSN: 1, situacao: 'comum', vServ: '500.00' });
```

## Pedágio

```js
import { calcularPedagioDaEntrada, resultadoDoPedagioParaJson } from 'calculadora-rtc/pedagio';

const { resultado, avisoDadosSimulados } = calcularPedagioDaEntrada({
  dataHoraEmissao: '2026-06-03T03:00:00-03:00',
  ufMunicipioOrigem: 'AC', codigoMunicipioOrigem: 1200013,
  cst: '000', cClassTrib: '000002', baseCalculo: '200',
  trechos: [
    { numero: 1, uf: 'AC', municipio: 1200013, extensao: '10' },
    { numero: 2, uf: 'AL', municipio: 2700102, extensao: '30' },
  ],
}, { dados });
resultadoDoPedagioParaJson(resultado);
```

## Dados abertos

```js
import { criarServicoDeDadosAbertos, consultarDadosAbertos } from 'calculadora-rtc/dados-abertos';

const servico = criarServicoDeDadosAbertos(dados);
consultarDadosAbertos(servico, '/ncm', { ncm: '24021000', data: '2027-01-01' });
consultarDadosAbertos(servico, '/nomenclatura/NFe/200003', { data: '2027-01-01' });
consultarDadosAbertos(servico, '/classificacoes-tributarias/cbs-ibs/por-atores', { data: '2027-01-01', fornecedor: '27' });
```

O caminho pode vir com ou sem o prefixo `/calculadora/dados-abertos`. Parâmetros obrigatórios ausentes e valores inválidos lançam os mesmos erros do controlador oficial.

## XML

```js
import { gerarXml, gerarXmlDoResultado } from 'calculadora-rtc/xml';

gerarXmlDoResultado(resultado, 'nfe');   // a partir do resultado do cálculo
gerarXml(lerJsonDecimal(textoDoRoc), 'cte'); // a partir do ROC em JSON já lido (lerJsonDecimal, de calculadora-rtc/numerico)
```

Documentos: `nfe`, `nfce`, `cte`, `cte-simplificado`, `bpe`, `bpe-tm`, `nf3e`.

## No navegador

O núcleo não usa APIs do Node.js. Com um empacotador (Vite, webpack, esbuild e outros), `import ... from 'calculadora-rtc'` recebe automaticamente a versão da entrada principal sem acesso a disco. Os dados não entram no código empacotado: copie a pasta `node_modules/calculadora-rtc/dados` para os arquivos públicos do site, carregue os JSON com `fetch` e monte uma fonte em memória:

```js
import { carregarDados, criarRepositorio, criarFonteEmMemoria, calcularOperacao } from 'calculadora-rtc';

const tabelas = {};
// Os nomes das tabelas estão em MANIFESTO.json (arquivos[].arquivo); os arquivos de alíquotas são opcionais.
const manifesto = await (await fetch('/dados/MANIFESTO.json')).json();
const nomes = [...manifesto.arquivos.map(({ arquivo }) => arquivo), 'aliquotas-gerais.json', 'aliquotas-proprias.json',
  'imposto-seletivo-automatico.json', 'regimes-aliquota-fixa.json', 'monofasia-combustiveis.json'];
for (const nome of nomes) tabelas[nome] = await (await fetch(`/dados/${nome}`)).json();
const dados = criarRepositorio(await carregarDados(criarFonteEmMemoria(tabelas)));

const { resultado } = calcularOperacao(entrada, { dados }); // no navegador, a opção dados é obrigatória
```

Inclua na fonte os arquivos de alíquotas (`aliquotas-gerais.json`, `aliquotas-proprias.json`, `imposto-seletivo-automatico.json`, `regimes-aliquota-fixa.json` e `monofasia-combustiveis.json`); sem eles, as alíquotas voltam a ser exigidas na entrada.
