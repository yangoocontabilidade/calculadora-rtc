# calculadora-rtc: calculadora de CBS, IBS e Imposto Seletivo da Reforma Tributária, com alíquotas de 2026 a 2033

[![npm](https://img.shields.io/npm/v/calculadora-rtc.svg)](https://www.npmjs.com/package/calculadora-rtc)
[![Downloads por mês](https://img.shields.io/npm/dm/calculadora-rtc.svg)](https://www.npmjs.com/package/calculadora-rtc)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
[![Node.js 22.12+](https://img.shields.io/badge/node-%3E%3D22.12-339933.svg)](package.json)
[![Sem dependências](https://img.shields.io/badge/depend%C3%AAncias-0-brightgreen.svg)](package.json)
[![Testes](https://img.shields.io/badge/testes-1954-success.svg)](docs/verificacao.md)
[![Data de corte das alíquotas](https://img.shields.io/badge/al%C3%ADquotas-corte%2026%2F11%2F2026-lightgrey.svg)](docs/aliquotas.md)

A **calculadora-rtc** calcula a **CBS** (Contribuição sobre Bens e Serviços), o **IBS** (Imposto sobre Bens e Serviços, estadual e municipal) e o **Imposto Seletivo (IS)** da **Reforma Tributária do Consumo (RTC)**, conforme a **LC 214/2025**, para qualquer ano da transição, **de 2026 a 2033 e seguintes, sem que seja preciso informar alíquotas**.

Ela foi construída a partir da **calculadora oficial da Receita Federal** do regime regular ([calculadora-rtc-regime-regular](https://github.com/ReceitaFederal/calculadora-rtc-regime-regular), versão 1.6.1), passando pela [auditoria completa do código oficial](https://github.com/yangoocontabilidade/auditoria-rtc-regime-regular) e pela sua reimplementação fiel em JavaScript, o [motor-rtc](https://github.com/yangoocontabilidade/motor-rtc-js). Em relação à oficial, a calculadora-rtc:

- **corrige os defeitos** identificados na auditoria, como o diferimento deduzido duas vezes e a base de cálculo negativa convertida em zero sem aviso;
- **implementa o que a oficial ainda não calcula**, como a monofasia dos combustíveis e os regimes de alíquota fixa da incorporação imobiliária e do parcelamento do solo;
- **traz as alíquotas embutidas**, oficiais e projetadas, com a situação, a fundamentação e a fonte de cada uma, para calcular e simular a transição sem consultar outra base;
- **aceita alíquotas informadas pelo usuário**, que prevalecem sobre as embutidas.

É uma biblioteca de módulos ECMAScript em **JavaScript puro**, sem dependências, para o **servidor (Node.js 22.12 ou superior)** ou o **navegador**, publicada no [npm](https://www.npmjs.com/package/calculadora-rtc) e mantida pela [Yangoo Contabilidade Digital](https://yangoocontabilidadedigital.com/).

| | |
|---|---|
| Pacote npm | [npmjs.com/package/calculadora-rtc](https://www.npmjs.com/package/calculadora-rtc) |
| Código-fonte | [github.com/yangoocontabilidade/calculadora-rtc](https://github.com/yangoocontabilidade/calculadora-rtc) |
| Instalação | `npm install calculadora-rtc` |

> **Ferramenta não oficial.** Projeto independente, sem vínculo com a Receita Federal, o Comitê Gestor do IBS ou o SERPRO. Parte das alíquotas embutidas são **projeções**, e não alíquotas vigentes; todas são rotuladas no resultado. As alíquotas e os dados têm data de corte, **não há compromisso de atualização**, e os resultados podem conter erros. Confira sempre a legislação aplicável na data do fato gerador. Leia o [aviso legal](AVISO-LEGAL.md).

## Sumário

- [O que a calculadora faz](#o-que-a-calculadora-faz)
- [Alíquotas embutidas](#alíquotas-embutidas)
- [Instalação e uso rápido](#instalação-e-uso-rápido)
- [Informando as próprias alíquotas](#informando-as-próprias-alíquotas)
- [Combustíveis: monofasia](#combustíveis-monofasia)
- [Imposto Seletivo](#imposto-seletivo)
- [Diferenças em relação à calculadora oficial](#diferenças-em-relação-à-calculadora-oficial)
- [Como o projeto foi construído](#como-o-projeto-foi-construído)
- [Verificação](#verificação)
- [Estrutura do projeto](#estrutura-do-projeto)
- [O que ainda não está coberto](#o-que-ainda-não-está-coberto)
- [Perguntas frequentes](#perguntas-frequentes)
- [Documentação](#documentação)
- [Sobre a Yangoo Contabilidade Digital](#sobre-a-yangoo-contabilidade-digital)
- [Contribuição, alíquotas incorretas e licença](#contribuição-alíquotas-incorretas-e-licença)

## O que a calculadora faz

| Funcionalidade | Situação |
|---|---|
| CBS, IBS estadual, IBS municipal e Imposto Seletivo por item e por operação, com totais e memória de cálculo | Igual à oficial, com as correções descritas abaixo |
| Alíquotas de CBS e IBS de 2026 em diante sem informar nada na entrada | Novo: alíquotas oficiais e projeções embutidas |
| Alíquotas aplicadas a cada item, com situação (`OFICIAL`, `PROJECAO`, `MP_EFEITOS_FUTUROS`, `INFORMADA`, `LEI_DO_ENTE`), fundamentação e fonte | Novo |
| Alíquotas próprias de Estados e Municípios a partir de 2029, quando houver lei do ente registrada | Novo |
| Monofasia dos combustíveis (cClassTrib 620001 a 620006), com as alíquotas ad rem da CBS da Portaria MF 3.074/2026 | Novo: a oficial responde erro de falta de implementação |
| Regimes de alíquota fixa da incorporação imobiliária (2,08% e 0,53%) e do parcelamento do solo (3,65%) | Novo: a oficial responde erro de falta de implementação |
| Locação de imóvel tributada sobre a receita bruta (3,65%) a partir de 2027 | Novo: a oficial exige as alíquotas na entrada |
| Alíquota ad valorem do Imposto Seletivo pelo NCM, conforme a MP 1.399/2026 | Novo, a partir de 2027-02-02 |
| Compras governamentais, suspensão com tributação regular, diferimento e redução de alíquota | Igual à oficial, com correções |
| Modo de observabilidade, com um erro por item | Igual à oficial |
| Bases de cálculo de NF-e, NFC-e, NFS-e e mercadorias, inclusive Simples Nacional e MEI | Igual à oficial |
| CBS e IBS do pedágio, por trecho | Igual à oficial, e calculado também a partir de 2027 |
| 33 consultas de dados abertos (UF, municípios, CST, cClassTrib, NCM, NBS, alíquotas e outras) | Igual à oficial, com correções |
| Grupo de tributação em XML para NF-e, NFC-e, CT-e, CT-e Simplificado, BP-e, BP-e TM e NF3-e | Igual à oficial |
| Contrato JSON da API oficial: mesmos campos, ordem, formatação e códigos de erro (`REG-`, `CAL-`, `VAL-`) | Igual à oficial; as informações novas vêm à parte |

Características técnicas:

- **JavaScript puro (ES2022)**, módulos ECMAScript, **tipos para TypeScript** incluídos (gerados a partir do JSDoc), **zero dependências** em produção e em teste.
- **Aritmética decimal exata** sobre `BigInt`, no modelo do `BigDecimal` do Java: nenhum valor de cálculo passa por `Number`.
- **Regras como dado**: as expressões de cálculo dos tratamentos tributários ficam nos dados oficiais e são avaliadas por um avaliador próprio de gramática restrita, sem `eval`.
- **Funções puras e fonte de dados injetável**: disco no Node.js, `fetch` ou memória no navegador.

## Alíquotas embutidas

Sem alíquota informada, a calculadora usa a tabela abaixo. A partir de 2034, valem as alíquotas de 2033 (LC 214/2025, art. 366).

| Ano | CBS | IBS estadual | IBS municipal | Situação |
|---|---:|---:|---:|---|
| 2026 | 0,9% | 0,1% | 0% | Oficial (LC 214/2025, arts. 343 e 346) |
| 2027 | 11,2% | 0,05% | 0,05% | CBS projetada; IBS oficial (art. 344) |
| 2028 | 11,2% | 0,05% | 0,05% | CBS projetada; IBS oficial (art. 344) |
| 2029 | 11,3% | 1,5853% | 0,2847% | Projeção |
| 2030 | 11,3% | 3,1706% | 0,5694% | Projeção |
| 2031 | 11,3% | 4,7558% | 0,8542% | Projeção |
| 2032 | 11,3% | 6,3411% | 1,1389% | Projeção |
| 2033 | 11,3% | 15,8528% | 2,8472% | Projeção |

Como as projeções são obtidas:

- **CBS**: alíquota de referência de **11,3%** calculada pelo **TCU** (Acórdão 2933/2026), ainda não fixada pelo Senado, menos 0,1 ponto percentual em 2027 e 2028 (art. 347).
- **IBS**: parcela de **18,7%** estimada pelo **Comitê Gestor do IBS** (Resolução CGIBS 14/2026). Ela é dividida entre Estados (15,8528%) e Municípios (2,8472%) pela participação do ICMS e do ISS na arrecadação de 2025 e aplicada pelas frações da transição: 10%, 20%, 30%, 40% e 100% de 2029 a 2033 (arts. 361 a 365).

A metodologia completa, com as fontes e o cálculo de cada valor, está em [docs/aliquotas.md](docs/aliquotas.md). Uma alíquota com situação `PROJECAO` **não é alíquota vigente**: é uma estimativa para simular a transição e deve ser substituída pela alíquota oficial quando ela for fixada.

Também acompanham o projeto os dados curados da base [dados-reforma-tributaria](https://github.com/yangoocontabilidade/dados-reforma-tributaria): reduções, *cashback*, Simples Nacional, MEI, nanoempreendedor, Imposto Seletivo, regimes específicos, transição, estimativas e fontes, em [dados/reforma](dados/reforma/README.md).

## Instalação e uso rápido

```bash
npm install calculadora-rtc
```

Página do pacote: [npmjs.com/package/calculadora-rtc](https://www.npmjs.com/package/calculadora-rtc). Requisitos: Node.js 22.12 ou superior. O pacote não tem dependências e já traz os dados fiscais e as alíquotas embutidas. Funciona com `import`, com `require` e em projetos TypeScript, com os tipos incluídos.

### Calcular uma operação de 2027 sem informar alíquotas

```js
import { calcularOperacao, lerOperacaoJson, resultadoParaJson } from 'calculadora-rtc';

const entrada = lerOperacaoJson(JSON.stringify({
  id: 'exemplo',
  versao: '1.0.0',
  dhFatoGerador: '2027-03-10T10:00:00-03:00',
  municipio: 4314902,
  uf: 'RS',
  itens: [{ numero: 1, ncm: '84713012', cst: '000', cClassTrib: '000001', baseCalculo: 1000 }],
}));

const { resultado, aliquotasAplicadas, avisoDadosSimulados } = calcularOperacao(entrada);
console.log(resultadoParaJson(resultado));
// ..."gIBSUF":{"pIBSUF":"0.05","vIBSUF":"0.50"...},"gIBSMun":{"pIBSMun":"0.05","vIBSMun":"0.50"...},
// "vIBS":"1.00","gCBS":{"pCBS":"11.20","vCBS":"112.00"...},"calculoSimulado":true
```

O resultado mantém o formato da API oficial. As alíquotas usadas vêm à parte, em `aliquotasAplicadas`:

```json
[{
  "nObj": 1,
  "cbs": { "valor": "11.2", "situacao": "PROJECAO", "fundamentacao": "Referência de 11,3% calculada pelo TCU, menos 0,1 p.p. (LC 214/2025, art. 347)", "fonte": "https://legis.senado.gov.br/..." },
  "ibsEstadual": { "valor": "0.05", "situacao": "OFICIAL", "fundamentacao": "LC 214/2025, art. 344", "fonte": "https://www.planalto.gov.br/..." },
  "ibsMunicipal": { "valor": "0.05", "situacao": "OFICIAL", "fundamentacao": "LC 214/2025, art. 344", "fonte": "https://www.planalto.gov.br/..." },
  "impostoSeletivo": null,
  "monofasia": null
}]
```

A mesma operação em 2033 resulta em CBS de 113,00, IBS estadual de 158,53 e IBS municipal de 28,47. Item calculado com alíquota projetada, informada ou de medida provisória sai com `calculoSimulado: true`.

Os dados fiscais e as alíquotas são carregados automaticamente na primeira chamada, em cerca de 70 ms, e reaproveitados nas seguintes. Para conferir o hash de cada tabela contra o manifesto, carregue-os antes com `await carregarDadosEmbutidos()` e passe o resultado na opção `dados`. A entrada principal (`calculadora-rtc`) reúne as funções mais usadas; as demais ficam nos caminhos de cada módulo, como `calculadora-rtc/operacao` e `calculadora-rtc/bases`. Bases de cálculo, pedágio, dados abertos, XML e uso no navegador estão em [docs/uso.md](docs/uso.md).

## Informando as próprias alíquotas

Qualquer alíquota que não esteja definitivamente fixada pode ser informada na entrada e prevalece sobre a embutida. As alíquotas de CBS e IBS vão em `aliquotasNominais`, em pontos percentuais, e cada componente é independente:

```json
{ "numero": 1, "cst": "000", "cClassTrib": "000001", "baseCalculo": 1000, "aliquotasNominais": { "cbs": "8.8" } }
```

No exemplo, a CBS é calculada a 8,8% e o IBS continua com as alíquotas embutidas. O componente informado sai com situação `INFORMADA` em `aliquotasAplicadas`, e a operação recebe o aviso 6 (cálculo com alíquotas informadas). Até 2026 as alíquotas são as oficiais, e `aliquotasNominais` é recusado, como na calculadora oficial.

Leis de Estados e Municípios que fixem alíquota própria de IBS a partir de 2029 podem ser registradas em `dados/aliquotas-proprias.json` e são aplicadas com situação `LEI_DO_ENTE` (ver [docs/aliquotas.md](docs/aliquotas.md)).

## Combustíveis: monofasia

Os itens com tributação monofásica (CST 620, cClassTrib 620001 a 620006) informam o combustível no grupo `combustivel`:

```json
{
  "numero": 1, "ncm": "27101259", "cst": "620", "cClassTrib": "620001",
  "baseCalculo": 6000, "quantidade": 1000, "unidade": "L",
  "combustivel": { "codigo": "GASOLINA" }
}
```

| Tributo | Regra aplicada |
|---|---|
| CBS | Alíquota ad rem da Portaria MF 3.074/2026, a partir de 2027-01-08: gasolina R$ 0,7925/L, etanol anidro R$ 0,1922/L, diesel R$ 0,3515/L, biodiesel R$ 0,1480/L, GLP R$ 0,1677/kg, etanol hidratado R$ 0,1922/L, querosene de aviação R$ 0,0712/L e óleo combustível R$ 0,3403/kg |
| IBS em 2027 e 2028 | 0,05% estadual e 0,05% municipal sobre o valor da operação, na etapa em que a CBS é cobrada (LC 214/2025, art. 344, parágrafo único, III) |
| IBS a partir de 2029 | Alíquota ad rem informada em `combustivel.adRemIbs`, porque ainda não foi fixada nem estimada oficialmente |

No exemplo, a CBS é de 792,50 (1.000 L × 0,7925) e o IBS, de 6,00 (0,10% de 6.000). A `unidade` do item deve ser a do combustível (`L` ou `KG`). Em 2026 não há alíquotas ad rem cadastradas, e `adRemCbs` e `adRemIbs` devem ser informadas. Compra governamental com combustível é recusada, por falta de regra de cálculo. As alíquotas da CBS podem ser substituídas por `adRemCbs` e `adRemCbsBiocombustivel`. Nas operações com mistura (620002, 620004 a 620006), o percentual de biocombustível é informado em `percentualBiocombustivel`. Os detalhes estão em [docs/aliquotas.md](docs/aliquotas.md#monofasia-dos-combustíveis).

## Imposto Seletivo

Quando o item traz o grupo `impostoSeletivo` e não informa a alíquota, a alíquota ad valorem é obtida pelo NCM, conforme os Anexos IV e V da **MP 1.399/2026**, para fatos geradores a partir de 2027-02-02: bebidas açucaradas, cervejas, vinhos, destilados, produtos fumígenos, aeronaves e embarcações. NCM cuja alíquota depende de dado que o código não traz (teor alcoólico, destaque Ex, características de veículos) e a extração de bens minerais continuam exigindo a alíquota informada. A situação `MP_EFEITOS_FUTUROS` indica que a medida provisória ainda pode ser alterada ou perder a eficácia.

## Diferenças em relação à calculadora oficial

A calculadora-rtc mantém o comportamento da calculadora oficial 1.6.1 em tudo o que não é defeito, e a regressão oficial de 262 itens continua idêntica. As diferenças são:

| Ponto | Calculadora oficial 1.6.1 | calculadora-rtc |
|---|---|---|
| Alíquotas a partir de 2027 | Exigidas na entrada | Embutidas, com projeção rotulada; as informadas prevalecem |
| Diferimento | Valor diferido deduzido duas vezes do tributo devido | Deduzido uma vez |
| Base de CBS e IBS negativa | Vira zero sem aviso | Erro de validação com o valor apurado |
| Base por componentes com Imposto Seletivo | Base de CBS e IBS sem o valor da mercadoria | Derivada dos componentes |
| Monofasia dos combustíveis | Erro de falta de implementação | Calculada |
| Incorporação imobiliária e parcelamento do solo | Erro de falta de implementação | Calculados pela alíquota fixa da LC 214/2025 |
| Locação de imóvel sobre a receita bruta (221001) a partir de 2027 | Alíquotas exigidas na entrada | 3,65% distribuídos pelas referências; as informadas prevalecem |
| `calculoSimulado` e estado `CALCULO_SIMULADO` | Só com alíquota informada | Também com alíquota projetada ou de medida provisória, nos dois modos |
| Extensão do trecho de pedágio zero ou negativa | Divisão por zero (500) ou trecho negativo | Recusada na validação (400) |
| Imposto Seletivo | Alíquotas anuladas nos dados; só com alíquota informada | Pelo NCM, conforme a MP 1.399/2026, a partir de 2027-02-02 |
| Pedágio a partir de 2027 | Erro de alíquota não encontrada | Calculado com as alíquotas embutidas |
| Aviso de dados simulados | Sempre 6 a partir de 2027 | Casos 1 a 6, conforme a documentação oficial |
| Validações do item | CST e cClassTrib só conferidos com NCM ou NBS; quantidade só com IS; número de item repetido aceito | Aplicadas a todo item |
| Compra governamental e tributação regular | Falham ou se perdem quando um tributo não é calculado | Consolidadas com os tributos calculados |
| Erros CAL-012, CAL-008 e entradas inválidas de dados abertos e XML | Erro interno (500) | Erro de negócio ou de entrada, com mensagem |
| Data e hora com fração de segundo | Recusada | Aceita |

A lista completa, com o trecho do código oficial e o efeito de cada ponto, está em [docs/achados.md](docs/achados.md).

## Como o projeto foi construído

1. **Auditoria.** O código-fonte, os scripts SQL e os testes da calculadora oficial 1.6.1 foram lidos integralmente e documentados, sem executar a calculadora Java. A auditoria está publicada em [auditoria-rtc-regime-regular](https://github.com/yangoocontabilidade/auditoria-rtc-regime-regular).
2. **Reimplementação fiel.** Com base na auditoria, a calculadora foi recriada em JavaScript no [motor-rtc](https://github.com/yangoocontabilidade/motor-rtc-js), que reproduz inclusive os defeitos e confere com todos os gabaritos do repositório oficial.
3. **Correções e implementações.** A calculadora-rtc parte do motor-rtc e corrige cada defeito documentado, com o teste que demonstra a correção e a referência ao comportamento oficial.
4. **Alíquotas.** As alíquotas foram levantadas nas fontes primárias (LC 214/2025, TCU, CGIBS, MP 1.399/2026 e Portaria MF 3.074/2026) e embutidas com a metodologia documentada.

O método está descrito em [docs/engenharia-reversa.md](docs/engenharia-reversa.md).

## Verificação

Com o clone oficial (`CALCULADORA_OFICIAL`), a suíte tem **1.954 testes**, todos passando; sem ele, os testes de comparação são pulados. Entre os testes estão:

- a **regressão oficial de 262 itens**, que continua produzindo JSON idêntico ao gabarito oficial, caractere por caractere, inclusive os 738 textos de memória de cálculo;
- os **valores esperados** extraídos dos testes Java oficiais e os testes de controlador oficiais refeitos na calculadora;
- o **XML** dos 7 documentos fiscais, idêntico aos exemplos oficiais;
- testes de cada correção, que registram o comportamento oficial e o corrigido;
- testes das alíquotas, que recalculam as projeções a partir das premissas.

Os testes rodam a partir de um clone deste repositório. Os que comparam com o repositório oficial precisam também de um clone local dele:

```bash
git clone https://github.com/yangoocontabilidade/calculadora-rtc.git
cd calculadora-rtc
git clone https://github.com/ReceitaFederal/calculadora-rtc-regime-regular ../calculadora-oficial
git -C ../calculadora-oficial checkout 150cccbe414d4a5edea703e4f7a424af5aa222c7
CALCULADORA_OFICIAL=../calculadora-oficial npm test
```

Sem a variável, esses testes são pulados e o restante roda normalmente. Mais em [docs/verificacao.md](docs/verificacao.md).

## Estrutura do projeto

```
calculadora-rtc/
├── src/
│   ├── numerico/       Decimal exato, política de arredondamento, leitura de JSON decimal
│   ├── expressoes/     analisador e avaliador das expressões de cálculo
│   ├── aliquotas/      alíquotas embutidas, Imposto Seletivo, alíquota fixa e monofasia
│   ├── dados/          carga dos dados fiscais e consultas com vigência
│   ├── calculo/        cálculo de um tributo (CBS, IBS, IS) e memória de cálculo
│   ├── operacao/       item, operação, totais, observabilidade e validação da entrada
│   ├── contrato/       serialização do resultado no formato JSON oficial
│   ├── erros/          catálogo de erros e respostas no formato da API
│   ├── validacao/      validador de estrutura
│   ├── bases/          bases de cálculo unificadas, de mercadorias e de NFS-e
│   ├── pedagio/        CBS e IBS do pedágio
│   ├── dados-abertos/  consultas de dados abertos
│   └── xml/            geração do grupo de tributação em XML
├── types/              declarações de tipos para TypeScript, geradas a partir do JSDoc
├── dados/              tabelas fiscais oficiais, alíquotas embutidas e base de dados da reforma
├── ferramentas/        gerador das tabelas a partir dos scripts SQL oficiais e configuração dos tipos
├── test/               testes por módulo e corpus de verificação
└── docs/               documentação técnica
```

## O que ainda não está coberto

- Alíquotas ad rem do IBS sobre combustíveis a partir de 2029 e alíquotas próprias de Estados e Municípios: dependem de atos ainda não publicados e devem ser informadas.
- Classificações que continuam sem cálculo definido: a classificação 620007, as séries 800, 810 e 811 e a classificação 830001 (transferências, ajustes e estornos), que respondem erro de falta de implementação.
- Regime específico dos serviços financeiros, créditos presumidos, ajuste de competência, estorno de crédito e Zona Franca de Manaus.
- Consultas de NFS-e sobre indicador de operação e locais de fornecimento e incidência.
- Validação de XML contra os XSD oficiais.
- Versões da calculadora oficial posteriores à 1.6.1.

A lista completa está em [docs/limitacoes.md](docs/limitacoes.md) e o planejamento, no [ROADMAP](ROADMAP.md).

## Perguntas frequentes

**A calculadora-rtc é a calculadora oficial da Receita Federal?**
Não. É um projeto independente, baseado na calculadora oficial do regime regular 1.6.1, que corrige defeitos, implementa o que falta e embute alíquotas.

**Preciso informar as alíquotas de CBS e IBS?**
Não. Para qualquer data a partir de 2026, a calculadora usa as alíquotas oficiais e, onde ainda não há alíquota fixada, as projeções documentadas. Informar é opcional e serve para simular outro cenário ou aplicar uma alíquota publicada depois da data de corte.

**As alíquotas de 2027 em diante são as que serão cobradas?**
Não necessariamente. A CBS de 2027 em diante e o IBS de 2029 em diante são projeções baseadas nos cálculos do TCU e do Comitê Gestor do IBS. As alíquotas efetivas dependem de atos ainda não publicados, e cada item informa a situação da alíquota usada.

**Os valores batem com a calculadora oficial?**
Nos casos em que a oficial funciona sem defeito, sim: a regressão oficial de 262 itens sai idêntica. Nos pontos listados em [Diferenças em relação à calculadora oficial](#diferenças-em-relação-à-calculadora-oficial), a calculadora-rtc dá o resultado corrigido. Para reproduzir a oficial inclusive nos defeitos, use o [motor-rtc](https://github.com/yangoocontabilidade/motor-rtc-js).

**Ela calcula o Simples Nacional?**
Calcula a tributação do regime regular e monta as bases de cálculo previstas pela calculadora oficial para optantes do Simples Nacional, inclusive o regime de apuração de IBS e CBS fora do Simples (opção híbrida). O cálculo do DAS e do PGDAS-D não faz parte do escopo; os dados das faixas futuras do Simples Nacional acompanham o projeto em [dados/reforma](dados/reforma/README.md).

**Posso usar no navegador?**
Sim. O núcleo não usa APIs do Node.js; só o leitor de arquivos (`calculadora-rtc/dados/arquivos` e `calculadora-rtc/dados/embutidos`) é específico do servidor. Os empacotadores usam automaticamente a versão da entrada principal sem acesso a disco. No navegador, carregue os JSON de `dados/` com `fetch` e use `criarFonteEmMemoria`.

**Encontrei uma alíquota errada ou desatualizada. O que faço?**
Abra uma [issue](https://github.com/yangoocontabilidade/calculadora-rtc/issues/new/choose) com o modelo de alíquota incorreta e a fonte primária (lei, ato ou publicação oficial). Enquanto isso, informe a alíquota correta na entrada.

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/aliquotas.md](docs/aliquotas.md) | Alíquotas embutidas, metodologia das projeções, monofasia, Imposto Seletivo e alíquota fixa |
| [docs/uso.md](docs/uso.md) | Exemplos de uso de cada módulo |
| [docs/contrato.md](docs/contrato.md) | Entrada, saída JSON, alíquotas aplicadas, validação e erros |
| [docs/calculo.md](docs/calculo.md) | Fórmulas de CBS, IBS e IS, compras governamentais, diferimento, bases e pedágio |
| [docs/achados.md](docs/achados.md) | Comportamentos da calculadora oficial e o tratamento de cada um na calculadora-rtc |
| [docs/decisoes.md](docs/decisoes.md) | Decisões de projeto, com as alternativas consideradas |
| [docs/dados.md](docs/dados.md) | Origem, geração e formato dos dados |
| [docs/precisao.md](docs/precisao.md) | Aritmética decimal, arredondamento e formatação |
| [docs/arquitetura.md](docs/arquitetura.md) | Módulos e dependências entre eles |
| [docs/engenharia-reversa.md](docs/engenharia-reversa.md) | Como o comportamento da calculadora oficial foi obtido |
| [docs/divergencias-da-documentacao-oficial.md](docs/divergencias-da-documentacao-oficial.md) | Pontos em que a documentação oficial e o código Java discordam |
| [docs/verificacao.md](docs/verificacao.md) | Testes, corpus de verificação e deduções manuais |
| [docs/limitacoes.md](docs/limitacoes.md) | O que não está coberto e pontos não confirmados |
| [docs/glossario.md](docs/glossario.md) | Siglas e termos da reforma tributária |

## Sobre a Yangoo Contabilidade Digital

A calculadora-rtc é mantida pela [Yangoo Contabilidade Digital](https://yangoocontabilidadedigital.com/), contabilidade digital, consultiva e com atendimento humano, especializada em negócios digitais, prestadores de serviços, mercado criativo, tecnologia e inovação. Com matriz em Itapema/SC e filiais em Botucatu/SP e Brasília/DF, atende empresas em todo o Brasil e negócios com operações no exterior.

A Yangoo acompanha a transição da Reforma Tributária do Consumo de 2026 a 2033: IBS e CBS, Imposto Seletivo, o modelo híbrido de IBS e CBS no Simples Nacional, as mudanças nas notas fiscais e o *split payment*. Esta calculadora, o [motor-rtc](https://github.com/yangoocontabilidade/motor-rtc-js), a [auditoria da calculadora oficial](https://github.com/yangoocontabilidade/auditoria-rtc-regime-regular) e a base [dados-reforma-tributaria](https://github.com/yangoocontabilidade/dados-reforma-tributaria) fazem parte desse trabalho.

| Canal | Endereço |
|---|---|
| Site | [yangoocontabilidadedigital.com](https://yangoocontabilidadedigital.com/) |
| Blog | [yangoocontabilidadedigital.com/blog](https://yangoocontabilidadedigital.com/blog/) |
| GitHub | [github.com/yangoocontabilidade](https://github.com/yangoocontabilidade) |
| npm | [npmjs.com/~yangoo-contabilidade](https://www.npmjs.com/~yangoo-contabilidade) |
| Instagram | [@yangoocontabilidadedigital](https://www.instagram.com/yangoocontabilidadedigital/) |
| YouTube | [Yangoo Contabilidade Digital](https://www.youtube.com/@yangoocontabilidadedigital) |
| X | [@yangoo_oficial](https://x.com/yangoo_oficial) |

## Contribuição, alíquotas incorretas e licença

- Alíquota errada ou desatualizada: abra uma [issue](https://github.com/yangoocontabilidade/calculadora-rtc/issues/new/choose) com a fonte primária. O relato não gera obrigação de correção nem prazo.
- Como contribuir: [CONTRIBUTING.md](CONTRIBUTING.md)
- Código de conduta: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Segurança: [SECURITY.md](SECURITY.md)
- Governança e mantenedores: [GOVERNANCE.md](GOVERNANCE.md), [MAINTAINERS.md](MAINTAINERS.md)
- Histórico de mudanças: [CHANGELOG.md](CHANGELOG.md)
- Planejamento: [ROADMAP.md](ROADMAP.md)

Licença [MIT](LICENSE). Antes de usar, leia o [aviso legal](AVISO-LEGAL.md): a calculadora não é oficial, parte das alíquotas são projeções, e ela é fornecida sem garantia de atualização ou de ausência de erros. A procedência dos dados e as licenças de origem estão em [NOTICE](NOTICE) e em [dados/NOTICE.md](dados/NOTICE.md).
