# Cálculo de CBS, IBS e Imposto Seletivo

Este documento descreve o cálculo da calculadora-rtc. A base legal é a Lei Complementar 214/2025. O cálculo parte do cálculo da calculadora oficial 1.6.1, com as correções descritas em [achados.md](achados.md); as alíquotas estão em [aliquotas.md](aliquotas.md).

## Tributos

| Tributo | Código nos dados | Ente |
|---|---|---|
| Imposto Seletivo (IS) | 1 | União |
| CBS | 2 | União |
| IBS estadual | 3 | Estado ou Distrito Federal |
| IBS municipal | 4 | Município |

## Do item ao tributo

1. **Base do item.** Informada em `baseCalculo` ou montada pelos componentes (`gComponentesBC`: valor do produto, frete, seguro, outras despesas, impostos de importação, IS, descontos, PIS, COFINS, ICMS, FCP, ISSQN). Cada componente compõe a base conforme o ano (PIS e COFINS só em 2026; ICMS e ISSQN até 2032), a natureza (bem ou serviço) e o modelo do documento. Com Imposto Seletivo, as bases de CBS e IBS e a do IS são derivadas dos componentes.
2. **Alíquotas.** A partir de 2027, os componentes que a entrada não informa em `aliquotasNominais` recebem as alíquotas embutidas.
3. **Classificação tributária.** O `cClassTrib` vigente na data do fato gerador, compatível com o CST, aponta para um tratamento tributário. Na suspensão com tributação regular, o cálculo usa o tratamento da classificação regular informada.
4. **Tipo de alíquota.** Cada classificação tem um: padrão, uniforme nacional (referência), uniforme setorial, fixa, alíquotas combinadas (ad valorem e ad rem) ou sem alíquota.
5. **Expressões.** O tratamento traz até sete expressões, avaliadas em sequência; cada resultado alimenta a seguinte.

| Estágio | Expressão mais comum nos dados |
|---|---|
| Alíquota | `aliquota` |
| Alíquota efetiva | `aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)` |
| Base de cálculo | `baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado` |
| Tributo calculado | `baseCalculo*aliquotaEfetiva` |
| Tributo devido | `tributoCalculado` |
| Percentual de diferimento | `1.00` (nos tratamentos com diferimento) |
| Valor de diferimento | `tributoCalculado*1.00` |

Os dados oficiais têm 43 tratamentos e 21 textos de expressão distintos. Uma base negativa é recusada com erro de validação. A falha na avaliação de uma expressão responde `CAL-008`.

O percentual de redução da classificação, por tributo (por exemplo 30%, 60% ou 100%), entra na alíquota efetiva.

## Tratamentos com ajuste

Os tratamentos marcados com ajuste não têm expressão completa nos dados. A calculadora calcula dois grupos deles:

- **Alíquota fixa** (incorporação imobiliária e parcelamento do solo): o montante fixado em lei é distribuído entre os tributos pelas alíquotas de referência, e a parcela de cada tributo entra como a sua alíquota.
- **Monofasia dos combustíveis**: as expressões oficiais recebem as alíquotas ad rem e os percentuais resolvidos para o item.

Os demais respondem `CAL-007`. Os detalhes estão em [aliquotas.md](aliquotas.md).

## Imposto Seletivo

O IS é calculado antes da CBS e do IBS, porque compõe a base deles. A alíquota ad valorem é percentual sobre a base; a ad rem é valor por unidade de medida (exige quantidade e unidade). A alíquota vem, nesta ordem: das alíquotas nominais da entrada; das tabelas oficiais, cujos valores são nulos na versão 1.6.1; e, a partir de 2027-02-02, da regra por NCM da MP 1.399/2026, quando o item traz o grupo do imposto.

## Compras governamentais

Quando a operação traz `gCompraGov` (ente comprador e tipo de operação):

1. O redutor de compra governamental vigente (`pRedutorCompraGov`) reduz a alíquota efetiva. Nos dados oficiais ele vale 0, sem fim de vigência.
2. Os valores efetivos são redistribuídos conforme o ente: Distrito Federal equivale a Estado; consórcio público e Comitê Gestor do IBS equivalem a Município.
3. Parte da CBS é transferida ao ente conforme o percentual vigente: 0% até 2028; 10%, 20%, 30% e 40% de 2029 a 2032; 100% a partir de 2033.
4. O grupo `gTribCompraGov` mostra os valores brutos por tributo; os valores devidos exibidos já são os efetivos. Um tributo não calculado entra com zero na consolidação.

O percentual de transferência da CBS só é consultado quando há compra governamental.

## Diferimento

Nos tratamentos com diferimento, o tributo devido é o tributo calculado menos o valor diferido, com piso zero, e o tributo calculado permanece o da operação. Com 40% de diferimento sobre um tributo de 100, o devido é 60. A calculadora oficial deduz o valor diferido duas vezes; o efeito não aparece nos dados atuais, em que o diferimento é sempre de 100%.

## Tributação regular e suspensão

Na suspensão com tributação regular informada, o grupo principal fica zerado e `gTribRegular` recebe a alíquota efetiva e o valor que seriam devidos na tributação regular. A agregação mantém a parcela de cada tributo que traz o grupo.

## Monofasia

Os itens monofásicos não têm o grupo `gIBSCBS`; os valores ficam em `gIBSCBSMono`, com os subgrupos padrão, retenção, retido anteriormente e diferimento, conforme a classificação. O total do item é o valor monofásico mais a retenção menos o diferimento, sem ficar negativo. As regras estão em [aliquotas.md](aliquotas.md#monofasia-dos-combustíveis).

## Totais

Os totais da operação somam os valores de cada item com a precisão interna (escala 8) e arredondam uma vez, na saída. Por isso o total pode diferir em centavos da soma dos valores já arredondados de cada item.

## Bases de cálculo e pedágio

- **Base unificada de NF-e e NFC-e**: soma e subtrai os componentes conforme vigência, natureza e modelo, para três bases: regime regular (CBS e IBS), Imposto Seletivo e Simples Nacional. Componente informado fora do contexto gera aviso.
- **Bases de mercadorias** (IS e CBS/IBS) e **base simples de NFS-e**: valores que integram menos valores que não integram, com validação de ano e de campos extintos.
- **Base unificada de NFS-e**: regime regular e Simples Nacional, com documentos de ajuste, salão parceiro e locação de imóveis (fator de copropriedade). O regime de apuração de IBS e CBS do optante pelo Simples Nacional define se a base do Simples é calculada; problemas de negócio vão para a lista de erros da resposta, sem interromper o cálculo.
- **Pedágio**: as alíquotas de CBS, IBS estadual (UF do trecho) e IBS municipal (município do trecho) são rateadas pela fração da extensão de cada trecho e aplicadas sobre a mesma base. Em 2026 as alíquotas vêm das tabelas oficiais; a partir de 2027, das alíquotas embutidas. A soma dos trechos é sempre base vezes alíquota, a menos do arredondamento.

## Memória de cálculo

Cada tributo traz um texto que descreve o enquadramento legal, o tratamento, a base e a alíquota usados. O texto é montado com os modelos dos dados oficiais, inclusive a forma dos números (escala interna e notação como `0E-8`).
