# Alíquotas embutidas

A calculadora calcula sem que a entrada informe alíquotas. Este documento descreve de onde vem cada alíquota, como as projeções são obtidas, como substituí-las e o que o resultado informa sobre elas. A data de corte das alíquotas é 26/11/2026, para as gerais, e 27/11/2026, para as de combustíveis.

## Ordem de escolha

Para cada item e cada componente (CBS, IBS estadual e IBS municipal), a alíquota é a primeira disponível nesta ordem:

1. **Informada na entrada**, em `aliquotasNominais` (situação `INFORMADA`).
2. **Lei do ente**, registrada em `dados/aliquotas-proprias.json`, só para o IBS a partir de 2029 (situação `LEI_DO_ENTE`).
3. **Alíquota geral do ano**, em `dados/aliquotas-gerais.json` (situação `OFICIAL` ou `PROJECAO`). Na falta de lei própria, o ente aplica a alíquota de referência da sua esfera (LC 214/2025, art. 14, § 3º).

Em 2026, as alíquotas continuam vindo das tabelas da calculadora oficial, e `aliquotasNominais` é recusado, como na oficial. O resultado registra a alíquota aplicada do mesmo modo.

## Alíquotas gerais por ano

| Ano | CBS | IBS estadual | IBS municipal |
|---|---:|---:|---:|
| 2026 | 0,9% (oficial) | 0,1% (oficial) | 0% (oficial) |
| 2027 | 11,2% (projeção) | 0,05% (oficial) | 0,05% (oficial) |
| 2028 | 11,2% (projeção) | 0,05% (oficial) | 0,05% (oficial) |
| 2029 | 11,3% (projeção) | 1,5853% (projeção) | 0,2847% (projeção) |
| 2030 | 11,3% (projeção) | 3,1706% (projeção) | 0,5694% (projeção) |
| 2031 | 11,3% (projeção) | 4,7558% (projeção) | 0,8542% (projeção) |
| 2032 | 11,3% (projeção) | 6,3411% (projeção) | 1,1389% (projeção) |
| 2033 em diante | 11,3% (projeção) | 15,8528% (projeção) | 2,8472% (projeção) |

### Alíquotas oficiais

- **2026**: CBS de 0,9% (LC 214/2025, art. 346) e IBS estadual de 0,1% (art. 343). Em 2026 essas alíquotas não equivalem necessariamente a tributo a recolher (art. 348).
- **2027 e 2028**: IBS de 0,05% estadual e 0,05% municipal (art. 344).

### Projeção da CBS

O TCU calculou a alíquota de referência da CBS para 2027 em **11,3%** (Acórdão 2933/2026, com valor apurado de 11,3468%). O cálculo foi encaminhado ao Senado, e a alíquota ainda não foi fixada. A projeção usa:

- **2027 e 2028**: 11,3% menos 0,1 ponto percentual, ou seja, **11,2%** (art. 347);
- **2029 em diante**: **11,3%**, por falta de cálculo oficial posterior.

### Projeção do IBS

1. **Parcela do IBS na alíquota-padrão: 18,7%.** É o percentual que o Comitê Gestor do IBS usa na memória de cálculo da Resolução CGIBS 14/2026, em que a base de cálculo do IBS é a arrecadação de ICMS e ISS dividida por 18,70%.
2. **Divisão entre Estados e Municípios.** Os 18,7% são divididos pela participação do ICMS (R$ 863 bilhões) e do ISS (R$ 155 bilhões) na arrecadação de 2025, dados do Siconfi citados na mesma resolução:
   - estadual: 18,7 × 863 / 1.018 = **15,8528%**;
   - municipal: 18,7 × 155 / 1.018 = **2,8472%**.
   A divisão segue a lógica da lei, que calibra as alíquotas estaduais pela receita de referência dos Estados e as municipais pela dos Municípios (arts. 361 a 365). Os valores são arredondados a 4 casas, com empate para o par.
3. **Transição.** O IBS integral é aplicado pela fração da receita de referência que ele passa a cobrir: 10% em 2029, 20% em 2030, 30% em 2031, 40% em 2032 e 100% a partir de 2033 (arts. 361 a 365). De 2034 em diante valem as alíquotas de 2033 (art. 366).

A multiplicação do IBS integral pela fração da transição é uma simplificação. As alíquotas de referência efetivas serão fixadas pelo Senado Federal a partir da receita de referência de cada ano, e podem diferir da projeção.

As premissas ficam no campo `premissas` de `dados/aliquotas-gerais.json`, e um teste recalcula todas as projeções a partir delas.

## Alíquotas próprias de Estados e Municípios

A partir de 2029, Estados e Municípios podem fixar a própria alíquota de IBS por lei. Leis publicadas podem ser registradas em `dados/aliquotas-proprias.json`, vazio na data de corte:

```json
[
  {
    "esfera": "estadual",
    "codigo": 43,
    "inicio": "2029-01-01",
    "fim": null,
    "variacao": "0.5",
    "fundamentacao": "Lei estadual nº ..., art. ...",
    "fonte": "https://..."
  }
]
```

- `esfera`: `estadual` (código da UF) ou `municipal` (código IBGE do Município).
- `valor` fixa a alíquota; `variacao` soma ou subtrai pontos percentuais da alíquota de referência. Informe um ou outro.
- `inicio` e `fim` (inclusivo, ou nulo) delimitam a vigência.

Em 2027 e 2028 o IBS é fixado pela LC 214/2025 (art. 344), e as alíquotas próprias não são aplicadas.

## Imposto Seletivo pelo NCM

Quando o item traz o grupo `impostoSeletivo` sem alíquota informada, e a data é a partir de **2027-02-02**, a alíquota ad valorem é procurada em `dados/imposto-seletivo-automatico.json`, pelo prefixo mais longo do NCM, conforme os Anexos IV e V da **MP 1.399/2026**:

| Prefixo do NCM | Produto | Alíquota |
|---|---|---:|
| 22021000 | Bebidas açucaradas | 2,6% |
| 2203 | Cerveja de malte | 4,2% |
| 2204, 2206 | Vinhos e outras bebidas fermentadas | 8% |
| 2205 | Vermutes e outros vinhos aromatizados | 12% |
| 2208 | Demais destilados | 24% |
| 2401 a 2404 | Tabaco e demais produtos fumígenos | 37,5% |
| 8802 | Aeronaves | 6,8% |
| 89033 | Barcos a motor | 12% |
| 8903 | Demais embarcações de recreio ou esporte | 7,8% |

Não recebem alíquota automática os NCM cuja alíquota depende de dado que o código não traz: teor alcoólico (22060090, 22089000), tipo de destilado (22084000), tipo de vinho (22042100, 22042211, 22042219, 22042910), destaque Ex de cigarros (24021000, 24022000), aeronaves excluídas (88026000), automóveis (8703) e utilitários (870421, 870431, 87044100, 87045100, 87046000, 87049000). Nesses casos, quando o cadastro oficial registra incidência do imposto para o NCM, a alíquota deve ser informada em `aliquotasNominais.impostoSeletivo`; sem incidência registrada, o item é calculado sem Imposto Seletivo. A extração de bens minerais (NCM 2601, 2709 e 2711) também exige a alíquota informada.

A situação `MP_EFEITOS_FUTUROS` indica que a medida provisória ainda pode ser alterada ou perder a eficácia. O item com alíquota automática do Imposto Seletivo sai marcado como cálculo simulado.

## Regimes de alíquota fixa

A incorporação imobiliária, o parcelamento do solo e a locação de imóvel tributada sobre a receita bruta pagam um montante fixo sobre a receita, que a lei distribui entre CBS, IBS estadual e IBS municipal na proporção das respectivas alíquotas de referência (`dados/regimes-aliquota-fixa.json`):

| cClassTrib | Regime | Total |
|---|---|---:|
| 220001, 221002 | Incorporação imobiliária (LC 214/2025, art. 485, I) | 2,08% |
| 220002, 221003 | Incorporação imobiliária de interesse social (art. 485, II) | 0,53% |
| 220003, 221004 | Parcelamento do solo (art. 486) | 3,65% |
| 221001 | Locação, cessão onerosa ou arrendamento de bem imóvel sobre a receita bruta (art. 487, §§ 2º e 12) | 3,65% |

Nos dados oficiais, as classificações 220001 a 220003 vigoram apenas em 2026-01-01; nas demais datas valem 221002 a 221004.

O regime da locação é opcional e vale só para contratos por prazo determinado firmados até a publicação da LC 214/2025, com as condições de comprovação e registro do art. 487, § 1º; nos contratos residenciais, vale pelo prazo original ou até 31/12/2028, o que ocorrer primeiro. A calculadora não confere essas condições: usar a classificação 221001 pressupõe que a opção é válida.

A parcela de cada tributo é `total × referência do tributo / soma das referências`, com 8 casas. Em 2027 e 2028, as referências são a CBS sem a redução de 0,1 ponto (11,3%) e o IBS de 0,05% em cada esfera (art. 344, IV). Exemplo em 2026, com referências 0,9%, 0,1% e 0%: os 2,08% viram 1,872% de CBS e 0,208% de IBS estadual. A parcela sai como projeção sempre que uma das referências for projetada, e é ela, com a fundamentação do regime, que aparece em `aliquotasAplicadas`.

Na incorporação imobiliária e no parcelamento do solo, cujo tratamento oficial tem ajuste e não é calculado pela oficial, a parcela vale mesmo com alíquota informada. Na locação (221001), a oficial calcula pelas alíquotas nominais: a alíquota informada prevalece, e a parcela só preenche o componente não informado. Em 2026 a distribuição coincide com as alíquotas dos dados oficiais (3,285% de CBS e 0,365% de IBS estadual).

## Monofasia dos combustíveis

Os itens com CST 620 e cClassTrib 620001 a 620006 seguem o regime específico dos combustíveis (LC 214/2025, arts. 172 a 180). O item identifica o combustível no grupo `combustivel`:

| Campo | Conteúdo |
|---|---|
| `codigo` | `GASOLINA`, `EAC`, `DIESEL`, `BIODIESEL`, `GLP`, `EHC`, `QAV` ou `OLEO_COMBUSTIVEL` (obrigatório) |
| `biocombustivel` | Biocombustível da mistura; o padrão é `EAC` para gasolina e `BIODIESEL` para diesel |
| `percentualBiocombustivel` | Percentual do biocombustível na mistura; obrigatório em 620002 e 620004 a 620006 |
| `variacaoPontoPercentual` | Diferença entre a mistura e o percentual obrigatório, em pontos percentuais; padrão 0 |
| `adRemCbs`, `adRemCbsBiocombustivel` | Alíquotas ad rem da CBS, em reais por unidade, que substituem as cadastradas |
| `adRemIbs`, `adRemIbsBiocombustivel` | Alíquotas ad rem do IBS, em reais por unidade, exigidas em 2026 e a partir de 2029 |

A quantidade do item deve estar na unidade do combustível, informada em `unidade`: `L` (litros, com o volume convertido a 20 °C) ou `KG` (quilogramas). Outra unidade é recusada. Item com monofasia em operação de compra governamental também é recusado, porque não há regra de cálculo da redução sobre alíquota ad rem.

### CBS

Alíquotas ad rem da **Portaria MF 3.074/2026**, com efeitos a partir de **2027-01-08**, o 91º dia após a publicação, em 09/10/2026:

| Código | Combustível | Alíquota |
|---|---|---:|
| `GASOLINA` | Gasolina e suas correntes | R$ 0,7925/L |
| `EAC` | Etanol anidro combustível | R$ 0,1922/L |
| `DIESEL` | Óleo diesel e suas correntes | R$ 0,3515/L |
| `BIODIESEL` | Biodiesel (B100) | R$ 0,1480/L |
| `GLP` | GLP, inclusive o derivado de gás natural | R$ 0,1677/kg |
| `EHC` | Etanol hidratado combustível | R$ 0,1922/L |
| `QAV` | Querosene de aviação | R$ 0,0712/L |
| `OLEO_COMBUSTIVEL` | Óleo combustível | R$ 0,3403/kg |

A portaria não abrange o biodiesel produzido com matéria-prima da agricultura familiar nem o GLP de uso doméstico em recipientes de até 13 kg, e não fixa alíquota para esses casos. O resultado traz a ressalva, e a alíquota aplicável deve ser informada em `adRemCbs`. Antes de 2027-01-08 não há alíquota cadastrada, e ela deve ser informada.

A redução de 0,1 ponto percentual de 2027 e 2028 não se aplica aos combustíveis (art. 347).

### IBS

- **2027 e 2028**: 0,05% estadual e 0,05% municipal sobre o **valor da operação** (`baseCalculo`), no momento da incidência da CBS (art. 344, parágrafo único, III). O valor entra no grupo monofásico das operações em que a CBS é cobrada (620001 e 620002); nas demais etapas o IBS é zero. O período vem de `ibs_sobre_o_valor` em `dados/monofasia-combustiveis.json`; sem o arquivo, vale o período da lei. As alíquotas são as de `aliquotasNominais` do item, embutidas ou informadas. O campo `adRemIBS` sai zero, porque a alíquota não é por unidade.
- **2026**: não há alíquota ad rem do IBS fixada para os combustíveis; ela deve ser informada em `adRemIbs`.
- **A partir de 2029**: alíquota ad rem, nacional e uniforme, ainda não fixada nem estimada oficialmente. A Portaria Conjunta MF/CGIBS nº 14/2026 define a metodologia, mas não os valores. A alíquota deve ser informada em `adRemIbs`; sem ela, o item é recusado com mensagem que indica o campo. A calculadora nunca assume zero.

O IBS monofásico é um só para o País e é calculado inteiro na posição do IBS estadual; a posição municipal fica zerada.

Durante 2027 e 2028, o IBS recolhido pode ser deduzido da CBS a recolher (art. 347, § 2º). Essa dedução acontece na apuração do contribuinte, e não no documento fiscal, por isso a calculadora a registra na fundamentação, mas não a abate do item.

### Grupos de saída por classificação

| cClassTrib | Operação | Grupo preenchido | Cálculo da CBS |
|---|---|---|---|
| 620001 | Tributação monofásica | `gMonoPadrao` | quantidade × ad rem |
| 620002 | Com responsabilidade pela retenção | `gMonoPadrao` e `gMonoReten` | o próprio combustível, mais o biocombustível retido: quantidade × pBio / (1 − pBio) × ad rem do biocombustível |
| 620003 | Com retenção por terceiros | `gMonoDif` | quantidade × ad rem, diferida integralmente |
| 620004, 620005 | Mistura de EAC acima ou abaixo do obrigatório | `gMonoRet` | quantidade × alíquota da mistura |
| 620006 | Cobrada anteriormente | `gMonoRet` | quantidade × alíquota da mistura |

A alíquota da mistura é `(1 − pBio) × ad rem do combustível + pBio × ad rem do biocombustível`. As expressões são as dos tratamentos 23 a 28 dos dados oficiais; a calculadora fornece as alíquotas e os percentuais que a oficial fixa no código.

### O que não está coberto

- A identificação do combustível pelo NCM ou pelo código de produto da ANP (`cProdANP`): nem o Decreto 12.955/2026 nem os dados oficiais trazem essa correspondência. O combustível é informado no item.
- As alíquotas ad rem do IBS a partir de 2029.
- A classificação 620007 (perecimento, roubo, furto ou extravio), que continua sem cálculo definido.

## O que o resultado informa

`calcularOperacao` e `calcularTributosDetalhado` devolvem, além do resultado no formato da API oficial, a lista `aliquotasAplicadas`, com um elemento por item:

| Campo | Conteúdo |
|---|---|
| `nObj` | Número do item |
| `cbs`, `ibsEstadual`, `ibsMunicipal` | `valor`, `situacao`, `fundamentacao` e `fonte` da alíquota usada; nulo quando o componente não usa a alíquota geral (como a CBS dos combustíveis) |
| `impostoSeletivo` | `adValorem`, `adRem`, `situacao`, `fundamentacao` e `fonte`, ou nulo |
| `monofasia` | Combustível, descrição, unidade, ressalva, biocombustível, percentual da mistura e os grupos `cbs` e `ibs`, com `adRem`, `adRemBiocombustivel`, `adValorem`, situação, fundamentação e fonte; nulo fora da monofasia |

O item calculado com alíquota projetada, informada ou de medida provisória sai com `calculoSimulado: true`. O aviso de dados simulados da operação segue os casos da documentação oficial: 6 quando algum item informa alíquota, 4 para compra governamental com Imposto Seletivo, 3 para Imposto Seletivo, 2 para compra governamental e 1 nos demais casos a partir de 2027.

O pedágio também usa as alíquotas gerais a partir de 2027 e devolve as alíquotas aplicadas por trecho.

## Atualização e relato

As alíquotas refletem as fontes consultadas até a data de corte. Não há compromisso de atualizá-las quando novas alíquotas forem fixadas (ver o [aviso legal](../AVISO-LEGAL.md)). Alíquotas incorretas ou desatualizadas podem ser relatadas nas [issues](https://github.com/yangoocontabilidade/calculadora-rtc/issues), com a fonte primária. Enquanto isso, a alíquota correta pode ser informada na entrada.
