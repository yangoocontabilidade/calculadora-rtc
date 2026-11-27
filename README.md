# motor-rtc: calculadora de CBS, IBS e Imposto Seletivo em JavaScript (Reforma Tributária do Consumo)

[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
[![Node.js 22+](https://img.shields.io/badge/node-%3E%3D22-339933.svg)](package.json)
[![Sem dependências](https://img.shields.io/badge/depend%C3%AAncias-0-brightgreen.svg)](package.json)
[![Testes](https://img.shields.io/badge/testes-1886-success.svg)](docs/verificacao.md)

**motor-rtc** é um motor de cálculo da **Reforma Tributária do Consumo (RTC)** escrito em **JavaScript puro**, sem dependências. Ele calcula a **CBS** (Contribuição sobre Bens e Serviços), o **IBS** (Imposto sobre Bens e Serviços, estadual e municipal) e o **Imposto Seletivo (IS)** das operações do **regime regular**, com os mesmos resultados da **calculadora oficial da Receita Federal** ([calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular), versão 1.6.1).

É uma biblioteca de módulos ECMAScript para rodar no **servidor (Node.js 22 ou superior)** ou no **navegador**, sem interface, sem servidor HTTP e sem banco de dados: os dados fiscais (alíquotas, classificações tributárias, CST, NCM, NBS, municípios) acompanham o pacote em arquivos JSON versionados.

Mantido pela [Yangoo Contabilidade Digital](https://yangoocontabilidadedigital.com/).

> **Ferramenta não oficial.** Projeto independente, sem vínculo com a Receita Federal ou com o SERPRO. Os resultados reproduzem a calculadora oficial na versão indicada, mas não têm valor oficial, podem conter divergências ou erros e não são atualizados automaticamente com a legislação. Confira os resultados e consulte sempre a legislação (LC 214/2025) e os canais oficiais. Leia o [aviso legal](AVISO-LEGAL.md).

## Sumário

- [O que o motor faz](#o-que-o-motor-faz)
- [Versão da calculadora oficial reproduzida](#versão-da-calculadora-oficial-reproduzida)
- [Instalação e uso rápido](#instalação-e-uso-rápido)
- [Como o cálculo de CBS, IBS e IS funciona](#como-o-cálculo-de-cbs-ibs-e-is-funciona)
- [Como o projeto foi construído](#como-o-projeto-foi-construído)
- [Como a equivalência é verificada](#como-a-equivalência-é-verificada)
- [Estrutura do projeto](#estrutura-do-projeto)
- [O que ainda não está coberto](#o-que-ainda-não-está-coberto)
- [Perguntas frequentes](#perguntas-frequentes)
- [Documentação](#documentação)
- [Sobre a Yangoo Contabilidade Digital](#sobre-a-yangoo-contabilidade-digital)
- [Contribuição, segurança e licença](#contribuição-segurança-e-licença)

## O que o motor faz

| Funcionalidade | Equivalente na calculadora oficial |
|---|---|
| Cálculo de CBS, IBS estadual, IBS municipal e Imposto Seletivo por item e por operação, com totais | `POST /calculadora/regime-geral` |
| Modo de observabilidade: cada item relata o próprio erro, e os totais consideram só os itens calculados | `POST /calculadora/observabilidade/regime-geral` |
| Memória de cálculo em texto, igual à do original | campo `memoriaCalculo` |
| Compras governamentais: redutor, valores efetivos por ente e transferência de CBS | grupo `gCompraGov` e `gTribCompraGov` |
| Suspensão com tributação regular, diferimento, redução de alíquota e alíquotas nominais (cálculo simulado a partir de 2027) | grupos `gTribRegular`, `gDif`, `gRed` |
| Base de cálculo unificada de NF-e e NFC-e (bases do regime regular, do IS e do Simples Nacional) | `POST /base-calculo/base-calculo-unificada` |
| Bases de cálculo de mercadorias (IS e CBS/IBS) e de NFS-e, inclusive a base unificada de NFS-e com Simples Nacional, MEI, salão parceiro e locação de imóveis | `POST /base-calculo/*`, `POST /nfse/base-calculo` |
| CBS e IBS do pedágio, rateados por trecho | `POST /calculadora/pedagio` |
| Consultas de dados abertos: UF, municípios, CST, classificações tributárias (cClassTrib), NCM, NBS, alíquotas, redutores, transferências, grupos de DF-e e de atores, nomenclatura | `GET /calculadora/dados-abertos/*` (33 consultas) |
| Geração do grupo de tributação em XML para NF-e, NFC-e, CT-e, CT-e Simplificado, BP-e, BP-e TM e NF3-e | `POST /calculadora/xml/generate` |
| Contrato JSON idêntico: mesma ordem de campos, mesma formatação de moeda, alíquota e quantidade, mesmas mensagens de erro e códigos (`REG-`, `CAL-`, `VAL-`) | serialização e tratamento de erros da API |

Características técnicas:

- **JavaScript puro (ES2022)**, módulos ECMAScript, tipagem por JSDoc, **zero dependências** em produção e em teste.
- **Aritmética decimal exata** sobre `BigInt`, com escala, no modelo do `BigDecimal` do Java: nenhum valor de cálculo passa por `Number`.
- **Regras como dado**: as expressões de cálculo dos tratamentos tributários ficam nos dados e são avaliadas por um avaliador próprio de gramática restrita (sem `eval`).
- **Funções puras**: o resultado depende só da entrada e dos dados carregados; não há rede nem estado global, e o relógio só é lido na consulta de grupos de DF-e sem data, como no original (e pode ser injetado).
- **Fonte de dados injetável**: os dados podem vir do disco (Node.js), de `fetch` (navegador) ou de memória.

## Versão da calculadora oficial reproduzida

| Item | Valor |
|---|---|
| Repositório | [ReceitaFederal/calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular) |
| Versão | 1.6.1 |
| Commit | `150cccbe414d4a5edea703e4f7a424af5aa222c7` |
| Licença do original | MIT |
| Banco de dados | reconstruído a partir dos scripts Flyway da mesma revisão (baseline B0001 e migrações V0002 a V0059) |

O motor acompanha essa revisão, e não necessariamente a mais recente. Versões publicadas depois dela (por exemplo, a 1.7.2) ainda não foram incorporadas: mudanças de regra ou de dados nessas versões podem produzir resultados diferentes. A atualização para uma nova versão está prevista no [ROADMAP](ROADMAP.md).

## Instalação e uso rápido

O pacote ainda não está publicado no npm. Clone o repositório:

```bash
git clone https://github.com/yangoocontabilidade/motor-rtc-js.git
cd motor-rtc-js
npm test
```

Requisitos: Node.js 22 ou superior. Não há nada a instalar: o projeto não tem dependências.

### Calcular uma operação

```js
import { readFile } from 'node:fs/promises';
import { carregarDados, criarRepositorio } from 'motor-rtc/dados';
import { criarFonteArquivos } from 'motor-rtc/dados/arquivos';
import { calcularTributos, lerOperacaoJson } from 'motor-rtc/operacao';
import { resultadoParaJson } from 'motor-rtc/contrato';

const dados = criarRepositorio(await carregarDados(criarFonteArquivos('./dados')));

const entrada = lerOperacaoJson(JSON.stringify({
  id: 'exemplo',
  versao: '1.0.0',
  dhFatoGerador: '2026-01-01T09:50:05-03:00',
  municipio: 4314902,
  uf: 'RS',
  itens: [{ numero: 1, ncm: '24021000', cst: '000', cClassTrib: '000001', baseCalculo: 200 }],
}));

const resultado = calcularTributos(entrada, { dados });
console.log(resultadoParaJson(resultado));
// {"objetos":[{"nObj":1,"tribCalc":{"IBSCBS":{"CST":"000","cClassTrib":"000001",
//   "gIBSCBS":{"vBC":"200.00","gIBSUF":{"pIBSUF":"0.10","vIBSUF":"0.20", ...
```

Em 2026, ano de teste da reforma, a CBS é de 0,9% e o IBS estadual de 0,1%; a base de 200,00 gera CBS de 1,80 e IBS estadual de 0,20.

### Outros usos

```js
import { calcularBaseUnificada } from 'motor-rtc/bases';
import { calcularPedagioDaEntrada } from 'motor-rtc/pedagio';
import { criarServicoDeDadosAbertos, consultarDadosAbertos } from 'motor-rtc/dados-abertos';
import { gerarXmlDoResultado } from 'motor-rtc/xml';
import { paraRespostaDeErro } from 'motor-rtc/erros';

const base = calcularBaseUnificada({ anoFatoGerador: 2027, tipoDocumento: 55, natureza: 'bem', vProd: '1000.00', vDesc: '50.00' });

const consultas = criarServicoDeDadosAbertos(dados);
const { corpo } = consultarDadosAbertos(consultas, '/classificacoes-tributarias/cbs-ibs/class-trib/000001', { data: '2027-01-01' });

const xml = gerarXmlDoResultado(resultado, 'nfe');

try {
  calcularTributos(entrada, { dados });
} catch (erro) {
  // Mesmo corpo de erro da API oficial: type, title, status, detail e timestamp.
  console.log(paraRespostaDeErro(erro, { baseUrl: 'https://exemplo', instante: new Date() }));
}
```

Mais exemplos em [docs/uso.md](docs/uso.md).

## Como o cálculo de CBS, IBS e IS funciona

Resumo do que o motor reproduz; o detalhamento está em [docs/calculo.md](docs/calculo.md).

1. **Validação da operação**: UF, município, data do fato gerador e tipo de documento fiscal (`tpDoc`).
2. **Preparação do item**: base de cálculo (informada ou montada por componentes como valor do produto, frete, descontos, ICMS e PIS/COFINS, conforme o ano), NCM ou NBS, CST e cClassTrib, alíquotas nominais.
3. **Classificação tributária e tratamento**: o cClassTrib vigente na data aponta para um tratamento tributário, que traz as expressões de cálculo.
4. **Imposto Seletivo**, quando há: base, alíquota ad valorem e ad rem, valor devido.
5. **CBS, IBS estadual e IBS municipal**: para cada tributo, o motor avalia em sequência as expressões de alíquota, alíquota efetiva, base de cálculo, tributo calculado, tributo devido e diferimento. Exemplos reais dos dados:
   - alíquota efetiva: `aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)`
   - base: `baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado`
   - tributo calculado: `baseCalculo*aliquotaEfetiva`
6. **Compras governamentais**: redutor por ente e transferência da CBS (0% até 2028; 10%, 20%, 30% e 40% de 2029 a 2032; 100% a partir de 2033, conforme os dados oficiais).
7. **Totais**: somados com a precisão interna e arredondados uma única vez na saída.

### Alíquotas de CBS e IBS

| Período | Origem da alíquota |
|---|---|
| 2026 (ano de teste) | Alíquotas de referência dos dados oficiais: CBS 0,9%, IBS estadual 0,1%, IBS municipal 0% |
| A partir de 2027 | Os dados oficiais não trazem alíquota de referência; o cálculo usa as **alíquotas nominais** informadas na entrada e o resultado é marcado como **cálculo simulado** |

Cada classificação tributária tem um tipo de alíquota (padrão, uniforme nacional, uniforme setorial, fixa, combinada ad valorem e ad rem, ou sem alíquota) e, quando aplicável, um percentual de redução por tributo, como as reduções de 30%, 60% e 100% previstas na LC 214/2025.

### Precisão numérica

A calculadora oficial usa `BigDecimal` com escala interna de 8 casas e arredondamento bancário (*half even*); divisões em expressões usam 34 dígitos significativos. A apresentação arredonda moeda para 2 casas, alíquota para 2 a 4 casas e quantidade para inteiro ou 4 casas. O motor reproduz todas essas regras, inclusive a forma textual dos números na memória de cálculo (por exemplo `0E-8`). Detalhes em [docs/precisao.md](docs/precisao.md).

## Como o projeto foi construído

O motor não foi construído comparando respostas com a calculadora oficial em funcionamento: a calculadora oficial em Java (Spring Boot, SQLite, Flyway e expressões JEXL) **nem chegou a ser executada**. Primeiro foi feita uma **[auditoria completa do projeto oficial](https://github.com/yangoocontabilidade/auditoria-rtc-regime-regular)**, em várias etapas, com a leitura do código-fonte, dos scripts SQL e dos testes, e tudo foi documentado. Com base nessa documentação, a calculadora foi recriada em JavaScript. Só então os resultados do motor foram comparados com os gabaritos do repositório oficial, e bateram.

Em linhas gerais:

1. **Leitura integral do original**: código de cálculo, serviços, modelos de entrada e saída, serializadores, tratamento de erros e os scripts SQL das migrações.
2. **Especificação antes do código**: cada fórmula, regra de arredondamento, consulta SQL e mensagem de erro foi descrita com a evidência no código Java, antes de ser implementada.
3. **Dados reconstruídos**: os scripts SQL oficiais foram aplicados, na ordem do Flyway, num SQLite temporário, e o estado final de cada uma das 54 tabelas virou um arquivo JSON (ver [docs/dados.md](docs/dados.md)).
4. **Implementação por camadas**, do mais simples ao mais composto: aritmética decimal, dados, avaliador de expressões, cálculo de um tributo, operação, contrato, bases, pedágio, dados abertos e XML.
5. **Verificação contra oráculos do repositório oficial**: os valores esperados escritos nos testes Java e os arquivos de saída esperada servem apenas de gabarito, nunca de fonte para escrever o cálculo.

Onde a calculadora oficial tem comportamento questionável ou indeterminado (por exemplo, processamento paralelo de itens, ordem de avisos, mensagens com formato inválido), o motor reproduz o comportamento observável e documenta a escolha. A metodologia completa está em [docs/engenharia-reversa.md](docs/engenharia-reversa.md). A auditoria completa da calculadora oficial, com o inventário dos arquivos, as fórmulas, as regras, os achados e a rastreabilidade, está publicada como um repositório próprio: [auditoria-rtc-regime-regular](https://github.com/yangoocontabilidade/auditoria-rtc-regime-regular).

## Como a equivalência é verificada

A suíte tem **1.886 testes** (`node --test`), todos passando. Entre eles:

- **Regressão oficial de 262 itens**: a entrada de teste do repositório oficial, com 262 itens de classificações variadas, produz um JSON idêntico ao gabarito oficial, caractere por caractere, inclusive a ordem dos campos e os 738 textos de memória de cálculo.
- **851 valores esperados** extraídos dos testes Java oficiais (cálculo por classificação, compras governamentais, totais, bases, pedágio e consultas).
- **Testes de controlador oficiais executados no motor**: os arquivos de teste Java das bases de cálculo e dos dados abertos são lidos e cada requisição é refeita no motor com as mesmas expectativas.
- **XML** dos 7 documentos fiscais idêntico aos exemplos oficiais.
- **14 deduções manuais** de casos-limite de arredondamento e precisão, recalculadas pelo próprio módulo numérico.

Os testes que comparam com os arquivos do repositório oficial precisam de um clone local dele:

```bash
git clone https://github.com/ReceitaFederal/calculadora-rtc-regime-regular ../calculadora-oficial
git -C ../calculadora-oficial checkout 150cccbe414d4a5edea703e4f7a424af5aa222c7
CALCULADORA_OFICIAL=../calculadora-oficial npm test
```

Sem a variável, esses testes são pulados e o restante roda normalmente. Mais em [docs/verificacao.md](docs/verificacao.md).

## Estrutura do projeto

```
motor-rtc/
├── src/
│   ├── numerico/       Decimal exato, política de arredondamento, leitura de JSON decimal
│   ├── expressoes/     analisador e avaliador das expressões de cálculo
│   ├── dados/          carga dos dados fiscais e consultas com vigência
│   ├── calculo/        cálculo de um tributo (CBS, IBS, IS) e memória de cálculo
│   ├── operacao/       item, operação, totais, observabilidade e validação da entrada
│   ├── contrato/       serialização do resultado no formato JSON oficial
│   ├── erros/          catálogo de erros e respostas no formato da API
│   ├── validacao/      validador de estrutura (equivalente às anotações de validação)
│   ├── bases/          bases de cálculo unificadas, de mercadorias e de NFS-e
│   ├── pedagio/        CBS e IBS do pedágio
│   ├── dados-abertos/  consultas de dados abertos
│   └── xml/            geração do grupo de tributação em XML
├── dados/              tabelas fiscais em JSON, manifesto com hashes e aviso de procedência
├── ferramentas/        gerador dos dados a partir dos scripts SQL oficiais
├── test/               testes por módulo e corpus de verificação
└── docs/               documentação técnica
```

Cada pasta está descrita em [docs/arquitetura.md](docs/arquitetura.md).

## O que ainda não está coberto

- Validação de XML contra os XSD oficiais (o motor gera o XML, mas não o valida).
- Consultas de NFS-e sobre indicador de operação e locais de fornecimento e incidência.
- Funcionalidades que a própria calculadora oficial 1.6.1 não implementa (monofasia alcançável, créditos presumidos, ajuste de competência, Zona Franca de Manaus, entre outras), que lá terminam em erro de falta de implementação.
- Versões da calculadora oficial posteriores à 1.6.1.

A lista completa e o planejamento estão no [ROADMAP](ROADMAP.md) e em [docs/limitacoes.md](docs/limitacoes.md).

## Perguntas frequentes

**O motor-rtc é a calculadora oficial da Receita Federal?**
Não. É uma reimplementação independente em JavaScript que reproduz os resultados da calculadora oficial do regime regular, versão 1.6.1.

**Ele calcula o Simples Nacional?**
O motor calcula a tributação do regime regular. Para optantes do Simples Nacional, ele monta as bases de cálculo previstas pela calculadora oficial, inclusive a base do Simples Nacional na NF-e e na NFS-e e o tratamento do regime de apuração de IBS e CBS do optante (a opção híbrida, ou Simples Nacional híbrido, em que IBS e CBS são apurados fora do Simples). O cálculo do DAS e do PGDAS-D não faz parte do escopo.

**Posso usar no navegador?**
Sim. O núcleo não usa APIs do Node.js; só o leitor de arquivos de dados (`motor-rtc/dados/arquivos`) é específico do servidor. No navegador, carregue os JSON de `dados/` com `fetch` e use `criarFonteEmMemoria`.

**Por que JavaScript e não chamar a API oficial?**
Para calcular sem rede e sem servidor, embutir o cálculo em aplicações web e sistemas de emissão, e ter um código pequeno e auditável. O cálculo é determinístico e roda localmente.

**Os valores batem com a calculadora oficial?**
Para a versão 1.6.1, sim, nos casos verificados: a regressão oficial de 262 itens sai idêntica e todos os valores esperados dos testes oficiais conferem. O motor foi escrito a partir da auditoria do código oficial, sem executar a calculadora Java, e só depois comparado com os gabaritos do repositório oficial.

**Quais anos o motor cobre?**
Os que a calculadora oficial cobre: 2026 com as alíquotas de teste e, a partir de 2027, com alíquotas nominais informadas na entrada (cálculo simulado), seguindo as vigências dos dados oficiais.

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/arquitetura.md](docs/arquitetura.md) | Módulos, dependências entre eles e decisões de projeto |
| [docs/calculo.md](docs/calculo.md) | Fórmulas de CBS, IBS e IS, alíquotas, compras governamentais, diferimento |
| [docs/precisao.md](docs/precisao.md) | Aritmética decimal, arredondamento e formatação |
| [docs/dados.md](docs/dados.md) | Origem, geração e formato dos dados fiscais |
| [docs/contrato.md](docs/contrato.md) | Entrada, saída JSON, validação e erros |
| [docs/uso.md](docs/uso.md) | Exemplos de uso de cada módulo |
| [docs/engenharia-reversa.md](docs/engenharia-reversa.md) | Como o comportamento da calculadora oficial foi obtido, etapa por etapa |
| [docs/achados.md](docs/achados.md) | Comportamentos notáveis da calculadora oficial e como o motor os trata |
| [docs/decisoes.md](docs/decisoes.md) | Decisões de projeto, com as alternativas consideradas |
| [docs/divergencias-da-documentacao-oficial.md](docs/divergencias-da-documentacao-oficial.md) | Pontos em que a documentação oficial e o código Java discordam |
| [docs/verificacao.md](docs/verificacao.md) | Testes, corpus de verificação e deduções manuais |
| [docs/limitacoes.md](docs/limitacoes.md) | O que não está coberto e pontos não confirmados |
| [docs/glossario.md](docs/glossario.md) | Siglas e termos da reforma tributária usados no código |

Ao longo do código, "original" designa a calculadora oficial na versão 1.6.1.

## Sobre a Yangoo Contabilidade Digital

O motor-rtc é mantido pela [Yangoo Contabilidade Digital](https://yangoocontabilidadedigital.com/), contabilidade digital, consultiva e com atendimento humano, especializada em negócios digitais, prestadores de serviços, mercado criativo, tecnologia e inovação. Com matriz em Itapema/SC e filiais em Botucatu/SP e Brasília/DF, atende empresas em todo o Brasil e negócios com operações no exterior.

A Yangoo acompanha a transição da Reforma Tributária do Consumo de 2026 a 2033: IBS e CBS, Imposto Seletivo, o modelo híbrido de IBS e CBS no Simples Nacional, as mudanças nas notas fiscais e o *split payment*. Este motor e o estudo técnico da calculadora oficial fazem parte desse trabalho.

| Canal | Endereço |
|---|---|
| Site | [yangoocontabilidadedigital.com](https://yangoocontabilidadedigital.com/) |
| Blog | [yangoocontabilidadedigital.com/blog](https://yangoocontabilidadedigital.com/blog/) |
| GitHub | [github.com/yangoocontabilidade](https://github.com/yangoocontabilidade) |
| Instagram | [@yangoocontabilidadedigital](https://www.instagram.com/yangoocontabilidadedigital/) |
| YouTube | [Yangoo Contabilidade Digital](https://www.youtube.com/@yangoocontabilidadedigital) |
| X | [@yangoo_oficial](https://x.com/yangoo_oficial) |

## Contribuição, segurança e licença

- Como contribuir: [CONTRIBUTING.md](CONTRIBUTING.md)
- Código de conduta: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Segurança: [SECURITY.md](SECURITY.md)
- Governança e mantenedores: [GOVERNANCE.md](GOVERNANCE.md), [MAINTAINERS.md](MAINTAINERS.md)
- Histórico de mudanças: [CHANGELOG.md](CHANGELOG.md)
- Planejamento: [ROADMAP.md](ROADMAP.md)

Licença [MIT](LICENSE). Antes de usar, leia o [aviso legal](AVISO-LEGAL.md): o motor não é oficial e é fornecido sem garantia de atualização ou de ausência de erros. Os dados fiscais em `dados/` derivam do repositório oficial da Receita Federal, também sob MIT; a procedência e a licença original estão em [dados/NOTICE.md](dados/NOTICE.md) e em [NOTICE](NOTICE).
