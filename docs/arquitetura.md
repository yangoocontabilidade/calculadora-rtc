# Arquitetura

O motor é uma biblioteca de módulos ECMAScript sem dependências. Cada pasta de `src/` é um módulo com um `index.js` público, exportado no `package.json` (`motor-rtc/<módulo>`). As dependências entre módulos vão sempre das camadas de cima para as de baixo:

```
numerico  ←  expressoes  ←  dados  ←  calculo  ←  operacao  ←  contrato
                                         ↑           ↑
                         erros, validacao        bases, pedagio, dados-abertos, xml
```

## Módulos

| Módulo | Responsabilidade | Arquivos principais |
|---|---|---|
| `numerico` | Tipo `Decimal` (inteiro `BigInt` com escala), política de precisão, formatação de moeda, alíquota e quantidade, leitura de JSON com decimais exatos | `decimal.js`, `politica.js`, `formatacao.js`, `json-decimal.js` |
| `expressoes` | Analisador e avaliador das expressões de cálculo gravadas nos tratamentos tributários | `analisador.js`, `expressao.js` |
| `dados` | Carga das tabelas JSON, índices e consultas com vigência; fonte de dados injetável | `carregador.js`, `indices.js`, `consulta-*.js`, `fonte.js`, `fonte-arquivos.js` |
| `calculo` | Cálculo de um tributo: CBS, IBS estadual, IBS municipal e Imposto Seletivo; tipos de alíquota; memória de cálculo | `calculo-tributo.js`, `calculo-imposto-seletivo.js`, `memoria/` |
| `operacao` | Item e operação: preparação, compra governamental, grupo IBS/CBS, monofasia, totais, modo normal e de observabilidade, validação de estrutura da entrada | `calculadora.js`, `observabilidade.js`, `preparacao-item.js`, `grupo-ibs-cbs.js` |
| `contrato` | Serialização do resultado no JSON da API oficial, campo a campo | `esquema-roc.js`, `serializacao.js` |
| `erros` | Catálogo de erros (códigos `REG-`, `CAL-`, `VAL-`), criação de erros de domínio e corpos de resposta | `catalogo.js`, `fabrica.js`, `resposta.js`, `observabilidade.js` |
| `validacao` | Validador de estrutura genérico, equivalente às anotações de validação dos modelos de entrada | `validador.js`, `mensagens.js` |
| `bases` | Bases de cálculo: unificada de NF-e e NFC-e, mercadorias, NFS-e simples e unificada | `unificada.js`, `mercadorias.js`, `unificada-nfse.js` |
| `pedagio` | CBS e IBS do pedágio por trecho | `calculo.js` |
| `dados-abertos` | Consultas de dados abertos e rotas equivalentes às do controlador oficial | `servico.js`, `rotas.js` |
| `xml` | Geração do grupo de tributação em XML | `esquema-xml.js`, `geracao.js` |

## Decisões de projeto

**Decimal próprio sobre `BigInt`.** A calculadora oficial usa `BigDecimal`, e a escala de cada valor aparece na saída (por exemplo `0E-8` na memória de cálculo). Um decimal com escala explícita reproduz isso sem bibliotecas externas. Nenhum valor de cálculo passa por `Number`.

**Regras como dado.** As fórmulas de cada tratamento tributário estão nos dados oficiais como texto (`TRTR_EXPRESSAO_*`). O motor as avalia com um analisador de gramática restrita (números, variáveis, `+ - * /` e parênteses), sem `eval`. A escolha de qual expressão aplicar e as guardas ficam no código, como no original.

**Dados versionados junto do código.** As tabelas fiscais vêm dos scripts SQL oficiais, convertidas em JSON com os decimais como texto. A fonte é injetável: disco no servidor, `fetch` ou memória no navegador.

**Sistema de erros idêntico.** Os mesmos códigos, títulos, mensagens e situações HTTP do original. Onde o original é indeterminado (itens processados em paralelo, ordem de avisos e de violações), o motor fixa uma ordem que é um dos resultados possíveis do original e a documenta.

**Defeitos do original reproduzidos.** Quando a calculadora oficial tem um comportamento particular (por exemplo, uma mensagem com formato inválido que vira erro interno, ou uma data lida da coluna errada), o motor reproduz o efeito observável e explica no comentário do código.

**Biblioteca, não serviço.** O motor não tem servidor HTTP. Funções como `paraRespostaDeErro` e `consultarDadosAbertos` devolvem o mesmo corpo que a API oficial, para quem quiser expor o motor por HTTP.

## Fluxo do cálculo de uma operação

```
lerOperacaoJson (texto JSON → modelo com Decimal)
  → validação de estrutura (anotações de validação do original)
  → prepararOperacao (UF, município, data do fato gerador, tipo de DF-e)
  → para cada item:
       prepararItem (base, nomenclatura, CST, alíquotas nominais, tratamento e classificação)
       calcularTributosDoItem (IS; depois CBS, IBS estadual e IBS municipal; memória de cálculo)
       montarIbsCbs (compra governamental, vBC, vIBS, tributação regular, monofasia)
  → totalizarOperacao (soma exata)
  → serializarResultado (formatação de saída e ordem de campos)
```
