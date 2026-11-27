# Uso

Todos os exemplos supõem os dados já carregados:

```js
import { carregarDados, criarRepositorio } from 'motor-rtc/dados';
import { criarFonteArquivos } from 'motor-rtc/dados/arquivos';

const dados = criarRepositorio(await carregarDados(criarFonteArquivos('./dados')));
```

## Cálculo da operação

```js
import { calcularOperacao, calcularTributosComObservabilidade, lerOperacaoJson } from 'motor-rtc/operacao';
import { resultadoParaJson, resultadoComObservabilidadeParaJson } from 'motor-rtc/contrato';
import { paraRespostaDeErro } from 'motor-rtc/erros';

const entrada = lerOperacaoJson(textoDaRequisicao);

try {
  const { resultado, avisoDadosSimulados } = calcularOperacao(entrada, { dados });
  responder(200, resultadoParaJson(resultado), { 'x-warning-dados-simulados': avisoDadosSimulados });
} catch (erro) {
  const corpo = paraRespostaDeErro(erro, { baseUrl: 'https://minha-api', instante: new Date() });
  responder(corpo.status, JSON.stringify(corpo));
}

// Um erro por item, sem interromper a operação:
const observado = calcularTributosComObservabilidade(entrada, { dados, baseUrl: 'https://minha-api' });
```

Opções do cálculo:

| Opção | Efeito |
|---|---|
| `ibsHabilitado` | Calcula o IBS mesmo sem NBS nem alíquota nominal; padrão verdadeiro, como na configuração local do original |
| `montarMemoria` | `null` desliga a memória de cálculo; uma função substitui o texto padrão |
| `validador` | `null` desliga a validação de estrutura; `criarValidadorDeEstrutura({ mensagens })` troca os textos |

## Bases de cálculo

```js
import {
  calcularBaseUnificada,
  calcularBaseIsMercadorias,
  calcularBaseCbsIbsMercadoriasDaEntrada,
  calcularBaseNfseDaEntrada,
  calcularBaseUnificadaNfseDaEntrada,
} from 'motor-rtc/bases';
import { paraJsonComDecimais } from 'motor-rtc/contrato';

const nfe = calcularBaseUnificada({ anoFatoGerador: 2027, tipoDocumento: 55, natureza: 'bem', vProd: '1000.00', vFrete: '50.00', vDesc: '50.00' });
paraJsonComDecimais(nfe); // {"baseRG":1000.00000000,"baseIS":1000.00000000,"baseSN":1000.00000000,"avisos":[]}

const nfse = calcularBaseUnificadaNfseDaEntrada({ anoFatoGerador: 2026, opSimpNac: 3, regApIBSCBSSN: 1, situacao: 'comum', vServ: '500.00' });
```

## Pedágio

```js
import { calcularPedagioDaEntrada, resultadoDoPedagioParaJson } from 'motor-rtc/pedagio';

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
import { criarServicoDeDadosAbertos, consultarDadosAbertos } from 'motor-rtc/dados-abertos';

const servico = criarServicoDeDadosAbertos(dados);
consultarDadosAbertos(servico, '/ncm', { ncm: '24021000', data: '2027-01-01' });
consultarDadosAbertos(servico, '/nomenclatura/NFe/200003', { data: '2027-01-01' });
consultarDadosAbertos(servico, '/classificacoes-tributarias/cbs-ibs/por-atores', { data: '2027-01-01', fornecedor: '27' });
```

O caminho pode vir com ou sem o prefixo `/calculadora/dados-abertos`. Parâmetros obrigatórios ausentes e valores inválidos lançam os mesmos erros do controlador oficial.

## XML

```js
import { gerarXml, gerarXmlDoResultado } from 'motor-rtc/xml';

gerarXmlDoResultado(resultado, 'nfe');   // a partir do resultado do motor
gerarXml(rocLidoDoJson, 'cte');          // a partir do ROC em JSON
```

Documentos: `nfe`, `nfce`, `cte`, `cte-simplificado`, `bpe`, `bpe-tm`, `nf3e`.

## No navegador

O núcleo não usa APIs do Node.js. Carregue os JSON de `dados/` e monte uma fonte em memória:

```js
import { carregarDados, criarRepositorio, criarFonteEmMemoria } from './motor-rtc/src/dados/index.js';

const tabelas = {};
for (const nome of nomesDasTabelas) tabelas[`${nome}.json`] = await (await fetch(`/dados/${nome}.json`)).json();
const dados = criarRepositorio(await carregarDados(criarFonteEmMemoria(tabelas)));
```
