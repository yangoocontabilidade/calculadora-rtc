# Precisão numérica

A calculadora oficial calcula com `BigDecimal` do Java. A calculadora reproduz esse modelo com o tipo `Decimal` (`src/numerico/decimal.js`): um inteiro `BigInt` e uma escala (número de casas decimais). A escala acompanha cada valor porque ela aparece no resultado, por exemplo na memória de cálculo.

## Regras

| Regra | Valor |
|---|---|
| Escala interna | 8 casas |
| Modo de arredondamento | *half even* (empate vai para o dígito par) |
| Soma, subtração e multiplicação | exatas |
| Divisão dentro das expressões | 34 dígitos significativos, depois escala 8 |
| Divisão por 100 de percentuais | escala 8 |
| Expressão que é só o nome de uma variável | devolve o valor sem arredondar |
| Totais | soma exata dos valores de escala 8; arredondamento só na saída |

## Formatação de saída

| Tipo de campo | Regra | Exemplos |
|---|---|---|
| Moeda | 2 casas, *half even* | `804.365` → `"804.36"`; `0.015` → `"0.02"` |
| Alíquota | arredonda a 4 casas, retira zeros à direita e mantém no mínimo 2 | `0.20800000` → `"0.208"`; `8.8` → `"8.80"` |
| Quantidade | inteiro se não há parte fracionária; senão 4 casas | `1000.0000` → `"1000"`; `55.55` → `"55.5500"` |

Na serialização do resultado, valor negativo num campo de moeda, alíquota ou quantidade é recusado antes do arredondamento, com a mensagem do original ("Números negativos não são permitidos para TDec1302").

## Forma textual

`Decimal.paraTexto()` segue o `BigDecimal.toString()`: usa notação científica quando a escala é positiva e o expoente ajustado é menor que -6 (`0E-8`, `5.0E-7`). `paraTextoPlano()` segue o `toPlainString()`.

## Entrada

`lerJsonDecimal` lê o JSON mantendo a escala de cada número (`2.50` continua com duas casas). Valores também podem chegar como texto. Um `Number` do JavaScript só é aceito com até 15 dígitos significativos, para evitar perda silenciosa.

## Literais das expressões

Os literais das expressões (`0`, `1`, `100`, `0.5`, `1.00`) passam por `Double` no original. Para esses cinco valores o resultado coincide com o decimal exato; a verificação está nas deduções manuais do corpus de testes.
