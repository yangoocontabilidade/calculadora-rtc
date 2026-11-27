# Cálculo de CBS, IBS e Imposto Seletivo

Este documento descreve o cálculo que o motor reproduz, na forma em que a calculadora oficial 1.6.1 o executa. A base legal é a Lei Complementar 214/2025; o comportamento descrito aqui é o do software oficial, que pode simplificar ou ainda não implementar partes da lei.

## Tributos

| Tributo | Código nos dados | Ente |
|---|---|---|
| Imposto Seletivo (IS) | 1 | União |
| CBS | 2 | União |
| IBS estadual | 3 | Estado ou Distrito Federal |
| IBS municipal | 4 | Município |

## Do item ao tributo

1. **Base do item.** Informada em `baseCalculo` ou montada pelos componentes (`gComponentesBC`: valor do produto, frete, seguro, outras despesas, impostos de importação, IS, descontos, PIS, COFINS, ICMS, FCP, ISSQN). Cada componente compõe a base conforme o ano (PIS e COFINS só em 2026; ICMS e ISSQN até 2032), a natureza (bem ou serviço) e o modelo do documento.
2. **Classificação tributária.** O `cClassTrib` vigente na data do fato gerador, compatível com o CST, aponta para um tratamento tributário. Na suspensão com tributação regular, o cálculo usa o tratamento da classificação regular informada.
3. **Tipo de alíquota.** Cada classificação tem um: padrão, uniforme nacional (referência), uniforme setorial, fixa, alíquotas combinadas (ad valorem e ad rem) ou sem alíquota.
4. **Expressões.** O tratamento traz até sete expressões, avaliadas em sequência; cada resultado alimenta a seguinte.

| Estágio | Expressão mais comum nos dados |
|---|---|
| Alíquota | `aliquota` |
| Alíquota efetiva | `aliquota*(1-percentualReducao)*(1-pRedutorCompraGov/100)` |
| Base de cálculo | `baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado` |
| Tributo calculado | `baseCalculo*aliquotaEfetiva` |
| Tributo devido | `tributoCalculado` |
| Percentual de diferimento | `1.00` (nos tratamentos com diferimento) |
| Valor de diferimento | `tributoCalculado*1.00` |

Os dados oficiais têm 43 tratamentos e 21 textos de expressão distintos. Uma base negativa vira zero.

## Alíquotas

| Período | Origem |
|---|---|
| 2026 | Alíquotas de referência dos dados: CBS 0,9%, IBS estadual 0,1%, IBS municipal 0%. |
| A partir de 2027 | Os dados não têm alíquota de referência. A entrada deve trazer as alíquotas nominais (`aliquotasNominais`) quando o CST exige o grupo IBS/CBS; o item fica marcado como cálculo simulado (`calculoSimulado`). Antes de 2027, alíquotas nominais são recusadas. |

Alíquota padrão é a de referência ajustada pela alíquota própria do ente (substituição, acréscimo ou decréscimo), quando houver. O percentual de redução da classificação, por tributo (por exemplo 30%, 60% ou 100%), entra na alíquota efetiva.

## Imposto Seletivo

O IS é calculado antes da CBS e do IBS, porque compõe a base deles. A alíquota ad valorem é percentual sobre a base; a ad rem é valor por unidade de medida (exige quantidade e unidade). As alíquotas vêm do produto (NCM) ou do serviço (NBS), com exceções por prefixo de código, ou das alíquotas nominais da entrada. Nos dados da versão 1.6.1 os valores das alíquotas de IS são anulados pelo script executado ao fim das migrações (`afterMigrate.sql`), de modo que o IS só tem valor quando as alíquotas nominais são informadas.

## Compras governamentais

Quando a operação traz `gCompraGov` (ente comprador e tipo de operação):

1. O redutor de compra governamental vigente (`pRedutorCompraGov`) reduz a alíquota efetiva. Nos dados da versão 1.6.1 ele vale 0, sem fim de vigência.
2. Os valores efetivos são redistribuídos conforme o ente: Distrito Federal equivale a Estado; consórcio público e Comitê Gestor do IBS equivalem a Município.
3. Parte da CBS é transferida ao ente conforme o percentual vigente: 0% até 2028; 10%, 20%, 30% e 40% de 2029 a 2032; 100% a partir de 2033.
4. O grupo `gTribCompraGov` mostra os valores brutos por tributo; os valores devidos exibidos já são os efetivos.

## Diferimento

Nos tratamentos com diferimento, o valor diferido é deduzido do tributo calculado e, depois, outra vez do tributo devido, com piso zero. Essa dedução dupla é do original e o motor a reproduz.

## Tributação regular e suspensão

Na suspensão com tributação regular informada, o grupo principal fica zerado e `gTribRegular` recebe a alíquota efetiva e o valor que seriam devidos na tributação regular. A agregação da tributação regular é encadeada entre CBS, IBS estadual e IBS municipal: se um deles não traz o grupo, o resultado é nulo.

## Totais

Os totais da operação somam os valores de cada item com a precisão interna (escala 8) e arredondam uma vez, na saída. Por isso o total pode diferir em centavos da soma dos valores já arredondados de cada item; é o comportamento do original.

## Bases de cálculo e pedágio

- **Base unificada de NF-e e NFC-e**: soma e subtrai os componentes conforme vigência, natureza e modelo, para três bases: regime regular (CBS e IBS), Imposto Seletivo e Simples Nacional. Componente informado fora do contexto gera aviso.
- **Bases de mercadorias** (IS e CBS/IBS) e **base simples de NFS-e**: valores que integram menos valores que não integram, com validação de ano e de campos extintos.
- **Base unificada de NFS-e**: regime regular e Simples Nacional, com documentos de ajuste, salão parceiro e locação de imóveis (fator de copropriedade). O regime de apuração de IBS e CBS do optante pelo Simples Nacional define se a base do Simples é calculada; problemas de negócio vão para a lista de erros da resposta, sem interromper o cálculo.
- **Pedágio**: as alíquotas padrão de CBS, IBS estadual (UF do trecho) e IBS municipal (município do trecho) são rateadas pela fração da extensão de cada trecho e aplicadas sobre a mesma base. A soma dos trechos é sempre base vezes alíquota, a menos do arredondamento.

## Memória de cálculo

Cada tributo traz um texto que descreve o enquadramento legal, o tratamento, a base e a alíquota usados. O motor monta o mesmo texto do original, inclusive a forma dos números (escala interna e notação como `0E-8`).
