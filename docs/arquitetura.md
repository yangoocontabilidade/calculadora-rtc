# Arquitetura

A calculadora é uma biblioteca de módulos ECMAScript sem dependências. Cada pasta de `src/` é um módulo; os módulos públicos têm um `index.js` exportado no `package.json` (`calculadora-rtc/<módulo>`). A entrada principal (`calculadora-rtc`) reúne as funções mais usadas: `src/index.js` no Node.js, com a carga automática dos dados do pacote, e `src/index.navegador.js` no navegador, sem acesso a disco. As declarações de tipos ficam em `types/`, geradas a partir do JSDoc. As dependências entre módulos vão sempre das camadas de cima para as de baixo:

```
numerico  ←  expressoes  ←  dados  ←  calculo  ←  operacao  ←  contrato
               aliquotas  ↗              ↑           ↑
                         erros, validacao        bases, pedagio, dados-abertos, xml
```

## Módulos

| Módulo | Responsabilidade | Arquivos principais |
|---|---|---|
| `numerico` | Tipo `Decimal` (inteiro `BigInt` com escala), política de precisão, formatação de moeda, alíquota e quantidade, leitura de JSON com decimais exatos | `decimal.js`, `politica.js`, `formatacao.js`, `json-decimal.js` |
| `expressoes` | Analisador e avaliador das expressões de cálculo gravadas nos tratamentos tributários | `analisador.js`, `expressao.js` |
| `aliquotas` | Resolvedores das alíquotas embutidas: gerais e próprias dos entes, Imposto Seletivo por NCM, alíquota fixa e monofasia dos combustíveis | `resolvedor.js`, `imposto-seletivo.js`, `aliquota-fixa.js`, `monofasia.js` |
| `dados` | Carga das tabelas oficiais e dos arquivos de alíquotas, índices e consultas com vigência; fonte de dados injetável | `carregador.js`, `repositorio.js`, `indices.js`, `consulta-*.js`, `fonte.js`, `fonte-arquivos.js`, `embutidos.js` |
| `calculo` | Cálculo de um tributo: CBS, IBS estadual, IBS municipal e Imposto Seletivo; tipos de alíquota; memória de cálculo | `calculo-tributo.js`, `calculo-imposto-seletivo.js`, `tipos-de-aliquota.js`, `memoria/` |
| `operacao` | Item e operação: preparação, alíquotas do item, monofasia, compra governamental, grupo IBS/CBS, totais, modo normal e de observabilidade, validação de estrutura da entrada | `calculadora.js`, `preparacao-item.js`, `monofasia-do-item.js`, `observabilidade.js`, `grupo-ibs-cbs.js` |
| `contrato` | Serialização do resultado no JSON da API oficial, campo a campo | `esquema-roc.js`, `serializacao.js` |
| `erros` | Catálogo de erros (códigos `REG-`, `CAL-`, `VAL-`), criação de erros de domínio e corpos de resposta | `catalogo.js`, `fabrica.js`, `resposta.js`, `observabilidade.js` |
| `validacao` | Validador de estrutura genérico, equivalente às anotações de validação dos modelos de entrada | `validador.js`, `mensagens.js` |
| `bases` | Bases de cálculo: unificada de NF-e e NFC-e, mercadorias, NFS-e simples e unificada | `unificada.js`, `mercadorias.js`, `unificada-nfse.js` |
| `pedagio` | CBS e IBS do pedágio por trecho | `calculo.js` |
| `dados-abertos` | Consultas de dados abertos e rotas equivalentes às do controlador oficial | `servico.js`, `rotas.js` |
| `xml` | Geração do grupo de tributação em XML | `esquema-xml.js`, `geracao.js` |

O módulo `aliquotas` não é exportado diretamente: os resolvedores são criados pelo carregador de dados e consultados pelo repositório (`resolverAliquotasGerais`, `resolverImpostoSeletivoAutomatico`, `resolverAliquotaFixa`, `resolverCbsAdRemDoCombustivel` e outros).

## Princípios

**Decimal próprio sobre `BigInt`.** A calculadora oficial usa `BigDecimal`, e a escala de cada valor aparece na saída (por exemplo `0E-8` na memória de cálculo). Um decimal com escala explícita reproduz isso sem bibliotecas externas. Nenhum valor de cálculo passa por `Number`.

**Regras como dado.** As fórmulas de cada tratamento tributário estão nos dados oficiais como texto (`TRTR_EXPRESSAO_*`). A calculadora as avalia com um analisador de gramática restrita (números, variáveis, `+ - * /` e parênteses), sem `eval`. A escolha de qual expressão aplicar e as guardas ficam no código.

**Alíquotas como dado.** As alíquotas embutidas, com situação, fundamentação e fonte, ficam em arquivos JSON separados das tabelas oficiais. Substituir uma projeção por alíquota oficial é uma troca de dados.

**Contrato oficial preservado.** O resultado segue o JSON da API oficial; as alíquotas aplicadas vêm ao lado dele.

**Erros do catálogo oficial.** Os mesmos códigos, títulos e situações HTTP do original. Onde o original responde erro interno para entrada inválida, a calculadora responde o erro de entrada previsto no catálogo. Onde o original é indeterminado (itens processados em paralelo, ordem de avisos e de violações), a calculadora fixa uma ordem que é um dos resultados possíveis do original.

**Correções documentadas.** Cada comportamento da calculadora oficial que foi corrigido está descrito em [achados.md](achados.md) e tem teste próprio.

**Biblioteca, não serviço.** A calculadora não tem servidor HTTP. Funções como `paraRespostaDeErro` e `consultarDadosAbertos` devolvem o mesmo corpo que a API oficial, para quem quiser expô-la por HTTP.

## Fluxo do cálculo de uma operação

```
lerOperacaoJson (texto JSON → modelo com Decimal)
  → validação de estrutura
  → prepararOperacao (números de item, UF, município, data do fato gerador, tipo de DF-e)
  → para cada item:
       prepararItem (base, nomenclatura, CST, alíquotas do item, tratamento e classificação,
                     parâmetros da monofasia)
       calcularTributosDoItem (IS; depois CBS, IBS estadual e IBS municipal; memória de cálculo)
       montarIbsCbs (compra governamental, vBC, vIBS, tributação regular, monofasia)
  → totalizarOperacao (soma exata)
  → serializarResultado (formatação de saída e ordem de campos)
  → aliquotasAplicadas (situação, fundamentação e fonte por item)
```
