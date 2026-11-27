# Achados sobre a calculadora oficial e o tratamento na calculadora-rtc

Este documento reúne comportamentos notáveis da calculadora oficial do regime regular (`ReceitaFederal/calculadora-rtc-regime-regular`, versão 1.6.1, commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`) identificados na auditoria do código Java, dos scripts de banco e dos testes: resultados que parecem errados mas são o comportamento real, caminhos que nunca são exercidos com os dados distribuídos, erros que saem com status ou código inesperados e testes oficiais que não servem como especificação.

A auditoria foi feita pela leitura do código, sem executar a calculadora Java. Quando um ponto depende de comportamento da plataforma Java ou de bibliotecas, e não apenas do código do projeto, isso é dito no próprio item ("inferido da especificação do Java").

Cada achado traz três partes:

- **Original**: o que a calculadora oficial faz, com a classe e o método quando ajudam a localizar o trecho.
- **Efeito**: a consequência no resultado ou na resposta.
- **Na calculadora-rtc**: como o ponto é tratado aqui. **Corrigido** significa que o resultado difere do oficial, com o comportamento correto; **Implementado**, que a calculadora-rtc calcula o que a oficial não calcula; **Mantido**, que o comportamento é igual ao oficial, porque não é defeito ou porque mudá-lo romperia o contrato da API. O [motor-rtc](https://github.com/yangoocontabilidade/motor-rtc-js) reproduz o comportamento oficial em todos os pontos.

Achados que dizem respeito à documentação oficial, e não ao código, estão em [divergencias-da-documentacao-oficial.md](divergencias-da-documentacao-oficial.md). As escolhas de projeto estão em [decisoes.md](decisoes.md).

## Resumo

| Tratamento | Achados |
|---|---|
| Corrigido | 1, 3, 5, 6, 7, 11, 19, 22, 23, 24, 28 (extensão do trecho), 29, 30, 31 (validação de NCM e NBS), 33 |
| Implementado | 9, 12, 13, 15 (em parte) |
| Mantido | 2, 4, 8, 10, 14, 16, 17, 18, 20, 21, 25, 26, 27, 28 (rateio por trecho), 31 (transferência do IBS), 32 |
| Informativo (testes oficiais) | 34 a 38 |

## Sumário

| Seção | Achados |
|---|---|
| [Cálculo e arredondamento](#cálculo-e-arredondamento) | 1 a 11 |
| [Dados: estado final do banco](#dados-estado-final-do-banco) | 12 a 16 |
| [Contrato JSON e erros](#contrato-json-e-erros) | 17 a 24 |
| [Bases de cálculo e pedágio](#bases-de-cálculo-e-pedágio) | 25 a 29 |
| [Dados abertos](#dados-abertos) | 30 e 31 |
| [XML](#xml) | 32 e 33 |
| [Testes oficiais](#testes-oficiais) | 34 a 38 |

## Cálculo e arredondamento

### 1. Diferimento subtraído duas vezes

**Original.** Em `CalculoCbsIbsService.calcularCbsIbs`, depois de calcular o valor de diferimento, o código subtrai esse valor do tributo calculado e, em seguida, subtrai o mesmo valor do resultado já reduzido para obter o tributo devido. Os dois resultados são limitados a zero:

```java
resultadoTributoCalculado = arredondarInterno(resultadoTributoCalculado.subtract(resultadoValorDiferimento));
resultadoTributoDevido    = arredondarInterno(resultadoTributoCalculado.subtract(resultadoValorDiferimento));
```

O tributo devido fica `calculado - 2 × diferido`, com piso zero, e o valor obtido pela expressão de tributo devido do tratamento é sobrescrito nesse ramo.

**Efeito.** Nos dados atuais o único percentual de diferimento é `1.00` (100%): calculado e devido resultam zero e a dupla subtração não aparece. Com um percentual parcial cadastrado no futuro, o devido sairia menor que o esperado (por exemplo, 40% de diferimento sobre 100 daria devido 20 em vez de 60), sem erro.

**Na calculadora-rtc.** Corrigido. O valor diferido é deduzido uma única vez: o tributo devido é o calculado menos o diferido, com piso zero, e o tributo calculado permanece o da operação. Com 40% de diferimento sobre 100, o devido é 60. A dedução está isolada em `deduzirDiferimento` (ver [calculo.md](calculo.md)).

### 2. Totais somados com escala 8 e arredondados uma única vez

**Original.** Os totais da operação (`IBSCBSTotalDomain`, `IBSTotalDomain`, `ImpostoSeletivoTotalDomain` e os acumuladores `*TotalAccumulator`) somam os valores de cada item na precisão interna (escala 8) e só arredondam a duas casas na serialização. O mesmo vale dentro do item: `vIBS` é a soma de `vIBSUF` e `vIBSMun` antes do arredondamento.

**Efeito.** O total exibido pode diferir da soma dos valores exibidos dos itens. No gabarito oficial de 262 itens, a soma dos `vCBS` exibidos é 779.14 e o total declarado é 779.17 (a soma sem arredondamento é 779.1724); o mesmo ocorre com `vIBSUF` (5.96 contra 5.99) e `vIBSMun` (4.33 contra 4.36). No item 1, `vIBSUF` e `vIBSMun` saem `0.12` cada e `vIBS` sai `0.25`. Quem concilia totais somando os valores exibidos encontra diferenças de centavos que são do original.

**Na calculadora-rtc.** Mantido: somas exatas sobre os valores de escala 8 e arredondamento *half even* só na saída (ver [precisao.md](precisao.md)). Não é defeito: arredondar uma única vez evita o acúmulo de erros de arredondamento.

### 3. Base de cálculo negativa vira zero sem aviso

**Original.** `CalculoCbsIbsService` substitui por zero uma base negativa resultante da expressão de base. O comentário no código diz que "aqui deveria ser lançada uma exceção" e que o zero é mantido por flexibilidade.

**Efeito.** Uma base negativa, por exemplo com Imposto Seletivo informado maior que a base na expressão `baseCalculoInformada-impostoSeletivoInformado+impostoSeletivoCalculado`, produz tributo zero sem nenhum aviso na resposta.

**Na calculadora-rtc.** Corrigido. A base negativa é recusada com erro de validação (`ErroGenericoValidacaoException`, REG-023), cuja mensagem traz o valor apurado: "A base de cálculo de CBS e IBS resultante é negativa (...)".

### 4. Variáveis de expressão que valem sempre zero

**Original.** Em `calcularCbsIbs`, as variáveis `aliquotaPadraoOuReferencia`, `aliquotaReferencia`, `aliquotaAdValorem`, `aliquotaAdRem`, `ajuste` e `redutor` são declaradas e passadas às expressões, mas nunca recebem valor (as atribuições estão só em comentário); entram nas expressões como zero. No Imposto Seletivo, o cálculo da alíquota e da alíquota efetiva pelas expressões do tratamento está comentado em `CalculoImpostoSeletivoService`, de modo que essas colunas dos tratamentos de IS não têm efeito.

**Efeito.** Nenhum com os 43 tratamentos atuais, que não usam essas variáveis. Uma expressão futura que use `redutor` ou `ajuste` calcularia com zero, sem erro. O indicador `inPossuiRedutor` vale 0 em todos os tratamentos e `inPossuiPercentualReducao` vale 1 em todos, sem função seletiva.

**Na calculadora-rtc.** Mantido: as variáveis existem no vocabulário e valem zero. Um teste confere que as expressões de todos os tratamentos dos dados só usam nomes conhecidos.

### 5. Base de CBS e IBS não derivada dos componentes quando há Imposto Seletivo

**Original.** Em `ProcessamentoItemService.validarBaseCalculoComComponentes`, quando o item traz `gComponentesBC` e o grupo `impostoSeletivo`, só a base do IS é conciliada; o método retorna sem preencher `item.baseCalculo`, e a base do regime regular calculada pelos componentes é descartada. O cálculo de CBS e IBS lê então `baseCalculoInformada` nula, que vale zero na expressão.

**Efeito.** Com a expressão de base padrão, a base de CBS e IBS passa a depender só dos valores de IS, sem o valor da mercadoria, a menos que `baseCalculo` seja informada. Um teste unitário oficial afirma esse comportamento como intencional. Quem usa componentes com Imposto Seletivo deve informar `baseCalculo` explicitamente.

**Na calculadora-rtc.** Corrigido. Com componentes e Imposto Seletivo, as duas bases são derivadas dos componentes e conciliadas com as bases declaradas, quando houver.

### 6. Percentual de transferência da CBS consultado em todo cálculo

**Original.** `CalculoTributoService.getGIBSCBS` chama `TransferenciaCBSService.getPercentualTransferencia(data)` para todo item com o grupo IBS/CBS, com ou sem compra governamental. O valor só é usado quando há `tpEnteGov`. Sem linha vigente, o serviço lança `RuntimeException`.

**Efeito.** Um dado exclusivo de compras governamentais é dependência de qualquer cálculo. Nos dados atuais a tabela cobre de 2026-01-01 em diante, então a falha só ocorreria para data sem linha vigente: o modo normal responderia 500 e a observabilidade, `CAL-999`.

**Na calculadora-rtc.** Corrigido. O percentual de transferência só é consultado quando a operação tem compra governamental.

### 7. Tributação regular agregada de forma encadeada

**Original.** `CalculoTributoService.getTributacaoRegular` encadeia `getTributacaoRegularCBS`, `getTributacaoRegularIBSUF` e `getTributacaoRegularIBSMun`. As duas últimas devolvem `null` quando o respectivo tributo não traz o grupo, descartando o que a CBS acumulou. Do mesmo modo, `getCompraGovernamental` exige os três tributos e lança `RuntimeException` ("Erro ao consolidar valores de compras governamentais...") quando falta um deles.

**Efeito.** Se o IBS estadual ou o municipal não for calculado, `gTribRegular` sai nulo mesmo que a CBS o tenha, e uma operação com compra governamental falha. Com a configuração distribuída (`application.ibs.enabled = true`) os três tributos são calculados e o efeito não aparece.

**Na calculadora-rtc.** Corrigido. A tributação regular agregada mantém a parcela de cada tributo que a traz, e a compra governamental é consolidada com os tributos calculados, com zero para o tributo não calculado.

### 8. Cálculo do IBS dependente de configuração

**Original.** `CalculoTributoService` calcula o IBS estadual e o municipal somente se `application.ibs.enabled` for verdadeiro, se o item tiver NBS ou se a alíquota nominal do ente for informada. Os dois perfis distribuídos usam `true`.

**Efeito.** Uma instância configurada com `false` não calcula IBS para bens (NCM) sem alíquota nominal, e é nesse cenário que os achados 7 e 9 se manifestam.

**Na calculadora-rtc.** Mantido. A chave é a opção `ibsHabilitado`, com padrão verdadeiro.

### 9. Monofasia inalcançável com os dados distribuídos

**Original.** Os sete tratamentos com monofasia (23 a 28 e 41) têm `inPossuiAjuste = 1`, e `CalculoCbsIbsService` lança `ErroFaltaImplementacaoException` para tratamentos com ajuste antes de chegar ao ramo de monofasia. Ficam sem efeito o ramo "Uniforme setorial" com monofasia, as constantes fixas no código (`PBIO = 30`, `PDIF = 100`, `VARIACAO_EAC = 5`, `ALIQUOTA_EAC = 0.1922`, `ALIQUOTA_GASOLINA_TIPO_A = 0.7925`) e os quatro grupos de saída. Além disso, as classes `Monofasia*Domain` devolvem nulo para o subgrupo quando falta o IBS estadual, descartando a parte da CBS, e ignoram o IBS municipal por comentário no código.

**Efeito.** Toda classificação monofásica (série 620) termina em erro de falta de implementação. Nenhum teste oficial ativo verifica o cálculo da monofasia.

**Na calculadora-rtc.** Implementado. As classificações 620001 a 620006 são calculadas com as alíquotas ad rem da CBS da Portaria MF 3.074/2026 e com a regra do IBS da LC 214/2025, a partir do combustível informado no item (ver [aliquotas.md](aliquotas.md#monofasia-dos-combustíveis)). As constantes fixas no código deram lugar a parâmetros do item. Ao tornar o ramo alcançável, apareceram e foram corrigidos outros três pontos: o cálculo era descartado porque a situação 620 só marca o grupo monofásico (`indGibscbsmono`), e não o grupo comum; o volume de biocombustível retido era calculado com o fator já arredondado a 8 casas (428,57143000 em vez de 428,57142857 para 1.000 L e mistura de 30%); e o total do item com diferimento integral (620003) ficava negativo. O IBS monofásico, único no País, é calculado inteiro na posição do IBS estadual.

### 10. Erro relatado no modo normal depende do escalonamento das threads

**Original.** `CalculadoraService.getDetalhesImposto` processa os itens com `parallelStream`, e cada item calcula CBS, IBS estadual e IBS municipal com `CompletableFuture`. Com mais de um item inválido, a exceção propagada é a que o paralelismo entregar primeiro, não necessariamente a do menor número de item (inferido da especificação do Java, sem execução).

**Efeito.** A mesma requisição pode produzir erros diferentes em execuções diferentes, o que dificulta reproduzir falhas e comparar respostas.

**Na calculadora-rtc.** Mantido o critério: itens e tributos são calculados em sequência, e o erro relatado é o do primeiro item na ordem de entrada, que é um dos resultados possíveis do original. O mesmo critério vale para os trechos do pedágio.

### 11. Validações que só ocorrem em parte dos itens

**Original.** Em `ProcessamentoItemService`:

- a coerência entre CST e `cClassTrib` (`validarClassificacaoTributariaCbsIbs`) só é verificada quando o item tem NCM ou NBS; o comentário atribui a exceção a uma demanda da plataforma;
- a regra "quantidade maior que zero" fica em `validarQuantidadeEUnidade`, chamada apenas quando há alíquota de Imposto Seletivo; a anotação de `quantidade` só limita dígitos;
- itens com `numero` repetido são aceitos, calculados e somados nos totais.

**Efeito.** Itens sem NCM e sem NBS podem combinar CST e classificação incompatíveis sem erro (o CST decide só a existência do grupo IBS/CBS; a classificação decide o resto). Quantidade zero ou negativa passa nos itens sem IS.

**Na calculadora-rtc.** Corrigido. O vínculo entre CST e cClassTrib e a quantidade maior que zero são conferidos em todo item, e itens com o mesmo número são recusados ("Número de item repetido", REG-023).

## Dados: estado final do banco

O banco oficial é gerado pelo Flyway, e o estado que vale é o final, depois de todas as migrações e do script `afterMigrate.sql`. Vários valores presentes no script base são alterados ou apagados depois (ver [dados.md](dados.md)).

### 12. Alíquotas do Imposto Seletivo anuladas pelo `afterMigrate.sql`

**Original.** O callback `afterMigrate.sql`, executado ao fim de toda migração, recria `ALIQUOTA_AD_VALOREM` e `ALIQUOTA_AD_REM` sem `NOT NULL` na coluna de valor e grava `NULL` em todas as linhas do tributo 1 (IS): 37 linhas ad valorem e 2 ad rem. Os valores históricos (5.27, 33.0, 91.0, 21.3 e outros) existem só no script base.

**Efeito.** Nenhuma alíquota de IS vem do banco. O IS só tem valor quando as alíquotas nominais do IS são informadas na requisição. Um banco montado sem o callback devolveria valores diferentes.

**Na calculadora-rtc.** Implementado. As tabelas oficiais continuam com as alíquotas nulas, mas, a partir de 2027-02-02, a alíquota ad valorem do item com grupo de Imposto Seletivo é obtida pelo NCM, conforme a MP 1.399/2026 (ver [aliquotas.md](aliquotas.md#imposto-seletivo-pelo-ncm)).

### 13. Alíquota de referência só para 2026

**Original.** A migração `V0053` apaga as linhas de `ALIQUOTA_REFERENCIA` com início posterior a 2026-12-31 e encerra as três restantes em 2026-12-31: CBS 0.9, IBS estadual 0.1 e IBS municipal 0.0. A tabela `ALIQUOTA_PADRAO` fica vazia desde `V0015`, então nenhuma UF ou município tem alíquota própria.

**Efeito.** Para datas a partir de 2027-01-01, os tipos de alíquota "Padrão" e "Uniforme nacional (referência)" sem alíquota nominal terminam em erro de alíquota não encontrada. Por isso, a partir de 2027 as alíquotas nominais são obrigatórias quando o CST exige o grupo IBS/CBS. Sem alíquotas nominais, não há cálculo a partir de 2027.

**Na calculadora-rtc.** Implementado. As tabelas oficiais não foram alteradas, mas, a partir de 2027, as alíquotas nominais que a entrada não informa são preenchidas com as alíquotas embutidas, oficiais ou projetadas (ver [aliquotas.md](aliquotas.md)).

### 14. Redutor de compra governamental 0.0, sem fim de vigência

**Original.** `V0019` insere um redutor de 50% a partir de 2027; `V0023` insere um redutor 0.0 para 2026; `V0053` apaga o de 50% e deixa o de 0.0 sem fim de vigência. Nos 33 tratamentos que o usam, a alíquota efetiva é multiplicada por `(1-pRedutorCompraGov/100)`.

**Efeito.** O fator vale 1 em qualquer data: a compra governamental redistribui valores entre os entes, mas não reduz a alíquota.

**Na calculadora-rtc.** Mantido, com os mesmos dados. O redutor é dado oficial, e a calculadora não presume outro valor.

### 15. Classificações aceitas na validação e recusadas no cálculo

**Original.** `CalculoCbsIbsService` lança `ErroFaltaImplementacaoException` para todo tratamento com ajuste (`inPossuiAjuste = 1`). `V0056` marca com ajuste os tratamentos 34 a 37 e apaga as alíquotas correspondentes. No estado final, 20 classificações de CBS e IBS terminam nesse erro: as de alíquota fixa dos tratamentos 34 a 36 e as das séries 620, 800, 810, 811 e 830001. À parte, `V0036` reduz a um único dia (2026-01-01) a vigência das classificações 220001 a 220003 e de seus vínculos.

**Efeito.** Existir na tabela de classificações não significa ser calculável. Esses itens respondem `CAL-007` e, na observabilidade, saem com estado `NAO_IMPLEMENTADO`.

**Na calculadora-rtc.** Implementado em parte. Os regimes de alíquota fixa (220001 a 220003 e 221002 a 221004) e a monofasia (620001 a 620006) passaram a ser calculados. Continuam respondendo `CAL-007` a classificação 620007 e as séries 800, 810, 811 e 830001, que não têm cálculo definido nos dados nem regra de alíquota que a calculadora possa aplicar (ver [limitacoes.md](limitacoes.md)). A vigência de um dia das classificações 220001 a 220003 é dado oficial e foi mantida.

### 16. Valores decimais em colunas `REAL`

**Original.** Alíquotas, percentuais, redutor e transferências são colunas `REAL` (ponto flutuante binário) no SQLite, lidas como `BigDecimal` pelo driver e pelo Hibernate. A escala escrita nos scripts não sobrevive ao armazenamento: `0.90` é guardado como o número 0,9.

**Efeito.** O valor que chega ao cálculo depende da conversão do driver; para os valores atuais (como `0.9`, `3.285`, `60.0`), a forma decimal mais curta reconstitui o número binário sem resíduo. Nos dados abertos esses valores aparecem na forma do `Double` do Java (`0.0`, `60.0`).

**Na calculadora-rtc.** Mantido. Os dados são extraídos do SQLite como texto decimal (`CAST(x AS TEXT)`), sem passar por `Number`, e guardados nessa forma. A conversão exata feita pelo driver Java não foi observada (inferido).

## Contrato JSON e erros

### 17. Validação de estrutura antes da consulta do município

**Original.** O Bean Validation (`@Valid` nos modelos de entrada) roda antes de qualquer consulta ao banco. O campo `municipio` tem `@Max(9999999)`.

**Efeito.** Um município com mais de sete dígitos, como `12000130`, é recusado pela estrutura (`VAL-006`, valor acima do máximo, ponteiro `#/municipio` na observabilidade; "Campos inválidos." no modo normal), e não pelo erro de município não encontrado (`REG-019`). O `REG-019` só aparece para códigos dentro do limite que não existem nos dados.

**Na calculadora-rtc.** Mantido. Com a validação de estrutura desligada (`validador: null`, equivalente a chamar o serviço diretamente), a calculadora relata `REG-019`.

### 18. Mensagens de validação dependentes do provedor e do idioma da JVM

**Original.** Entre as anotações de validação dos modelos de entrada, só `@Pattern(regexp = "\\d+")` declara mensagem própria ("Informar somente dígitos"). As demais usam a mensagem padrão do provedor de validação, no idioma da JVM; o texto não está no repositório. O provedor devolve as violações num conjunto sem ordem definida.

**Efeito.** O texto de "não deve ser nulo", "deve ser menor que ou igual a..." e similares varia conforme a instalação, e a ordem das violações na resposta 400 e nos erros do item varia entre execuções.

**Na calculadora-rtc.** Mantido. Tabela de mensagens substituível, com português do Brasil como padrão e uma tabela em inglês; os textos são inferidos dos arquivos de mensagens do provedor. A ordem adotada é a de declaração dos campos e das regras.

### 19. Mensagem com `s%` em `TributoSituacaoTributariaNaoEncontradoException`

**Original.** O modelo da mensagem é "Tributo com id s% não encontrado para situação tributária com id %s e data %s", com `s%` no lugar de `%s`. O `String.format` lê `% n` como separador de linha com a opção de espaço, combinação inválida, e lança `IllegalFormatFlagsException` (mensagem `Flags = ' '`) antes de a exceção de negócio existir (inferido da especificação do `java.util.Formatter`, sem execução). A exceção é usada em `TributoSituacaoTributariaService`, no caminho dos dados abertos, e a chamada ainda passa o id do tributo nulo como primeiro argumento.

**Efeito.** Onde deveria haver um 404 de entidade não encontrada (`CAL-012`), a resposta é erro de sistema não previsto (500) com detalhe `Flags = ' '`; na observabilidade, `FALHA_TECNICA` com `CAL-999`.

**Na calculadora-rtc.** Corrigido. A consulta responde `CAL-012` (404), com a mensagem montada: "Tributo não encontrado para situação tributária com id ... e data ...".

### 20. Valores negativos recusados pelos serializadores

**Original.** Os serializadores de moeda, alíquota e quantidade (`BigDecimalTDec1302Serializer`, `BigDecimalTDec0302_04Serializer`, `BigDecimalTDec1104OpRTCSerializer`) lançam `IllegalArgumentException` para `signum() < 0`, antes de arredondar. O Javadoc das três classes descreve um `DecimalFormat` sincronizado que o código não usa.

**Efeito.** Um valor como `-0.001`, que arredondaria para `0.00`, derruba a escrita da resposta. Um cálculo que produza valor negativo num campo formatado resulta em falha, e não em valor negativo.

**Na calculadora-rtc.** Mantido: `ErroSerializacao` com a mensagem do original ("Números negativos não são permitidos para TDec1302"). Com a recusa da base negativa (achado 3), o caso fica restrito a valores negativos produzidos por outras expressões. A resposta HTTP exata do original para falha durante a serialização não foi confirmada.

### 21. Zero de escala 8 escrito como `0E-8`

**Original.** Campos `BigDecimal` sem serializador próprio são escritos pelo Jackson com `toString()`, e não foi encontrada configuração `WRITE_BIGDECIMAL_AS_PLAIN`. É o caso das bases da base unificada (`baseRG`, `baseIS`, `baseSN`, escala 8) e do tributo por trecho do pedágio. O mesmo `toString()` é usado nos textos da memória de cálculo (`MemoriaCalculoService`).

**Efeito.** Um zero de escala 8 sai como `0E-8` e valores pequenos como `1E-8` (inferido da especificação do `BigDecimal`, sem execução; o exemplo oficial da base unificada mostra `870.00000000`, compatível). É JSON válido, mas comparações textuais com `0.00000000` falham. Na memória de cálculo, a base sai com escala 8 (`247.30000000`), a alíquota com escala 6 (`8.400000`) e a quantidade com a escala da entrada.

**Na calculadora-rtc.** Mantido: `Decimal.paraTexto()` segue `BigDecimal.toString()` (ver [precisao.md](precisao.md)). O texto da memória de cálculo coincide com os 738 textos do gabarito oficial.

### 22. Falhas de expressão relatadas como erro interno

**Original.** O código `CAL-008` e a exceção `ErroAvaliadorExpressaoAritmeticaException` existem no catálogo, mas nunca são lançados: o avaliador (`AvaliadorExpressaoAritmetica`) deixa passar `ArithmeticException`, `NumberFormatException` e exceções do JEXL.

**Efeito.** Divisão por zero ou variável ausente numa expressão resulta em 500 no modo normal e em `CAL-999` (`FALHA_TECNICA`) na observabilidade, nunca em `CAL-008`.

**Na calculadora-rtc.** Corrigido. A falha na avaliação de uma expressão, inclusive expressão vazia ou ausente, responde `CAL-008` ("Erro na avaliação de expressão aritmética"), com a causa na mensagem.

### 23. Aviso de dados simulados com ramos inalcançáveis

**Original.** `AvisoDadosSimuladosService.getWarningDadosSimulados` retorna o caso 6 (cálculos simulados) para qualquer data posterior a 2026-12-31 logo na primeira condição; em 2026 retorna o caso 5 (alíquotas fictícias) para os CST 010, 220 e 221 e, nos demais, nenhum aviso. A variável `temComprasGovernamentais` está fixa em falso, com um `TODO`.

**Efeito.** Os casos 1 (geral), 2 (compras governamentais), 3 (Imposto Seletivo) e 4 (compras governamentais com IS) nunca ocorrem: os que dependem de compra governamental, porque ela nunca é detectada, e todos os quatro, porque exigem data a partir de 2027, já capturada pelo caso 6. Os testes oficiais `deveRetornarCasoImpostoSeletivo` e `deveRetornarCasoGeral` esperam, apesar do nome, o caso 6.

**Na calculadora-rtc.** Corrigido. A partir de 2027, o aviso segue os casos documentados: 6 quando algum item informa alíquota, 4 para compra governamental com Imposto Seletivo, 3 para Imposto Seletivo, 2 para compra governamental e 1 nos demais casos. Em 2026 o comportamento é o oficial.

### 24. Ponteiros de erro e formato da data na observabilidade

**Original.** As violações de estrutura de um item usam o caminho cru da propriedade como ponteiro (`#/itens/0/impostoSeletivo.cst`), e não um JSON Pointer. A data e hora da entrada é lida por desserializador próprio com o formato `yyyy-MM-dd'T'HH:mm:ssXXX`, sem fração de segundo; um recurso de teste oficial (`00002_caso_mais_completo.json`) usa milissegundos e seria recusado.

**Efeito.** Clientes que interpretam `pointer` como JSON Pointer não chegam ao campo aninhado. Datas com milissegundos resultam em corpo ilegível (400).

**Na calculadora-rtc.** Corrigido. O ponteiro do item é um JSON Pointer também para campos aninhados (`#/itens/0/impostoSeletivo/cst`), e a data e hora aceita fração de segundo, sem alterar a data do fato gerador. O prefixo e a localização que a biblioteca de leitura acrescenta ao detalhe não são reproduzidos (ver [contrato.md](contrato.md)).

## Bases de cálculo e pedágio

### 25. Componentes da base unificada no nível de cima do JSON

**Original.** Na base unificada de NF-e e NFC-e, o campo `componentes` tem `@JsonUnwrapped`: `vProd`, `vFrete` e os demais componentes vêm no mesmo nível de `anoFatoGerador`, e não dentro de um objeto `componentes`. A mensagem de validação, porém, nomeia a violação pelo caminho do modelo (`componentes.vProd`).

**Efeito.** Um cliente que envie os componentes aninhados em `componentes` tem esses valores ignorados.

**Na calculadora-rtc.** Mantido, inclusive o caminho da violação. A resposta ao exemplo da documentação oficial é idêntica, caractere por caractere.

### 26. Ordem dos avisos da base unificada varia entre execuções

**Original.** `ElementoBaseCalculo` percorre os componentes por `Set.of(values())`, cuja ordem de iteração não é especificada e muda entre execuções da JVM; `BaseCalculoUnificadaService` acrescenta os avisos nessa ordem.

**Efeito.** A lista `avisos` pode vir em ordem diferente para a mesma requisição. As bases não são afetadas.

**Na calculadora-rtc.** Mantido o critério: ordem de declaração dos componentes, que é uma das ordens possíveis.

### 27. Três políticas de erro diferentes entre os endpoints de base

**Original.**

| Endpoint | Base final negativa | Ano fora de 2026 a 2033 |
|---|---|---|
| Base unificada NF-e e NFC-e | não recusada | não recusado: bases zero, com avisos |
| Base unificada NFS-e | 200, com `BASE-NEGATIVA` na lista de erros | sem ano mínimo |
| Mercadorias (IS e CBS/IBS) e NFS-e simples | 400 (`CampoInvalidoException`) | 400 |

A vigência de ICMS e ISS até 2032 gera aviso na base unificada de NF-e e NFC-e e erro 400 nos endpoints de mercadorias. Nos endpoints de mercadorias e na NFS-e simples, os campos têm padrão `BigDecimal.ZERO` e `@PositiveOrZero` sem `@NotNull`: campo ausente vale zero, mas `null` explícito substitui o padrão e quebra a soma. O OpenAPI desses endpoints anuncia 422 para erros de negócio, mas o código responde 400. A base unificada de NFS-e arredonda `baseRG` e `baseSN` a duas casas no próprio serviço (`BaseCalculoUnificadaNfseService`, `setScale(2, HALF_EVEN)`), fora da política de arredondar só na serialização, e mantém códigos provisórios (`EXXX-REGAP`, `EXXX-LOC-SN`).

**Efeito.** O mesmo tipo de problema tem status e formato diferentes conforme o endpoint.

**Na calculadora-rtc.** Mantido: as três políticas são reproduzidas por endpoint, inclusive o erro interno para `null` explícito (sem o texto da exceção Java) e o arredondamento local da NFS-e. Mudá-las alteraria o contrato de cada endpoint.

### 28. Total do pedágio sempre igual a base vezes alíquota

**Original.** `PedagioService` rateia as alíquotas de CBS e IBS pela fração `extensão do trecho / extensão total` e aplica cada fração sobre a mesma base. O campo `extensao` aceita zero e negativos.

**Efeito.** As frações somam 1 qualquer que seja o sinal, então o total é sempre base vezes alíquota, a menos do resíduo de arredondamento a 8 casas por trecho. Um trecho isolado pode ficar negativo (trechos de extensão -3 e 1 dão um trecho de -0.90 e total de 1.80), e o tributo por trecho, sem serializador próprio, é escrito negativo; o total, não. Extensão total zero resulta em divisão por zero (500). O tributo de cada trecho tem escala 8 e o total é arredondado uma única vez, como no achado 2.

**Na calculadora-rtc.** Mantido o rateio, que dá sempre base vezes alíquota. Corrigida a extensão: o campo `extensao` deve ser maior que zero (validação `Positive`, erro 400), o que elimina o trecho negativo e a divisão por zero. Os trechos são calculados em sequência; com falha em mais de um, vale a do primeiro.

### 29. Pedágio sem alíquota a partir de 2027

**Original.** O pedágio usa a alíquota padrão de CBS e IBS, que depende da alíquota de referência (achado 13) e não aceita alíquotas nominais.

**Efeito.** Para datas a partir de 2027-01-01, o pedágio termina em erro 404 de alíquota não encontrada, antes de chegar ao aviso de dados simulados.

**Na calculadora-rtc.** Corrigido. A partir de 2027, o pedágio usa as alíquotas embutidas e devolve as alíquotas aplicadas por trecho.

## Dados abertos

### 30. Data de atualização das consultas de IS sempre nula

**Original.** Nas consultas de classificações de Imposto Seletivo, `DadosAbertosService` lê a data de atualização de uma posição do resultado nativo que contém, na verdade, a coluna `SITR_IND_GDIF`, cujo valor é 0 ou 1. A conversão (`parseToLocalDate`) captura a exceção e devolve `null` sem registro em log.

**Efeito.** A data de atualização sai sempre nula, e por isso omitida da resposta, nas consultas de IS. Nas consultas de CBS e IBS a posição está correta e a data sai.

**Na calculadora-rtc.** Corrigido. A data de atualização é lida da coluna correta e sai na resposta.

### 31. Validação de NCM e NBS como erro 500 e valores fixos no código

**Original.** NCM ou NBS com caracteres não numéricos, ou com tamanho diferente do exigido em `ncm-aplicavel` e `nbs-aplicavel`, lançam `jakarta.validation.ValidationException`, que não tem tratador próprio em `ApiExceptionHandler` e cai no genérico. Em `consultarTransferenciasIBS`, os percentuais de transferência do IBS estão fixos no código (0 em 2026; 100 a partir de 2027), e não no banco.

**Efeito.** Um erro de entrada do cliente aparece como "Erro de sistema não previsto" (500), embora o OpenAPI anuncie 400. A transferência do IBS não muda com atualização de dados.

**Na calculadora-rtc.** Corrigido em parte. NCM e NBS fora do formato são campo inválido (`REG-024`, 400). Os percentuais de transferência do IBS fixos no código foram mantidos.

## XML

### 32. XML gerado a partir do ROC em JSON, sem reformatação

**Original.** A geração de XML recebe o ROC (resultado do cálculo) em JSON: cada número é lido como `BigDecimal` e escrito com `toString()`, sem reaplicar os formatos `TDec` do leiaute. A cópia do ROC para as classes JAXB é feita por nome (ModelMapper), e campos do ROC sem lugar no leiaute são descartados: `pDevTrib`, `adRemIS`, `memoriaCalculo`, os créditos presumidos e, na BP-e TM e na NF3-e, a monofasia do total. O redutor de compra governamental é a exceção formatada.

**Efeito.** O texto numérico do XML repete o texto do JSON recebido. Um ROC com escala 8 ou com notação científica (`0E-8`) gera XML que viola o XSD. Gerar o XML a partir dos valores internos do cálculo, e não da resposta serializada, daria escala 8.

**Na calculadora-rtc.** Mantido. `gerarXml` lê o ROC como JSON e escreve a forma textual do `BigDecimal`; `gerarXmlDoResultado` passa antes pela serialização da resposta. O XML dos sete documentos sai idêntico aos exemplos do repositório oficial.

### 33. Erros da geração de XML como erro interno

**Original.** O conversor de parâmetro aceita `nfse` como tipo de documento, mas o `switch` de `XmlService` não tem esse caso e lança `IllegalArgumentException` ("Tipo de documento não suportado: NFSE"). As verificações de cardinalidade do ROC (nenhum objeto, mais de um objeto onde só cabe um, total ausente) também lançam `IllegalArgumentException`. Nenhuma dessas exceções tem tratador próprio. No BP-e TM, o comentário diz que todos os objetos são alocados, mas o código exige exatamente um.

**Efeito.** Erros de entrada do cliente saem como 500.

**Na calculadora-rtc.** Corrigido. Esses casos são campo inválido (`REG-024`, 400), com as mesmas mensagens ("ROC deve conter ao menos um objeto", "ROC deve conter um item", "Total do ROC não informado", "Tipo de documento não suportado: NFSE"). O objeto do ROC sem o grupo IBSCBS responde "Objeto do ROC sem o grupo IBSCBS", e não a mensagem interna da biblioteca de cópia.

## Testes oficiais

Os testes do repositório oficial são a principal fonte de valores esperados para verificar a calculadora, mas parte deles não serve como especificação. O tratamento de cada caso no corpus de verificação está em [verificacao.md](verificacao.md).

### 34. Testes desativados contradizem um teste ativo

**Original.** `Teste_620001_1` e `Teste_totais_1`, ambos `@Disabled`, esperam valores monofásicos para a classificação 620001 (`vIBSMono` 14.70 no item e 14.71 no total, com um `FIXME` sobre alíquotas diferentes para UF e município). O teste ativo `Teste_validacao_22_ErroFaltaImplementacaoException` exige `ErroFaltaImplementacaoException` para a mesma classificação. Ao todo, sete classes estão desativadas, entre elas `Teste_510002_1`, cuja classificação não existe em 2026.

**Efeito.** O comportamento verificado para 620001 é a exceção (achado 9); os valores monofásicos dos testes desativados não descrevem a calculadora atual.

**Na calculadora-rtc.** Os valores dos testes desativados não são usados como oráculo. A classificação 620001 deixou de responder erro e é calculada pela regra descrita no achado 9; os valores de `vIBSMono` dos testes desativados pressupõem uma alíquota ad rem de IBS que nenhum ato oficial fixou.

### 35. `@DisplayName` contradiz a asserção

**Original.** Em `Teste_BaseCalculoUnificadaNfse_Controller`, quatro testes anunciam no nome de exibição um resultado e verificam outro. Exemplos: o cenário 7 diz "RG=80, SN=90" e afirma 75.0 e 90.0; o método de 2033 diz "baseRG=100, baseSN=90" e afirma 90.0 e 90.0; dois cenários de sucesso anunciam 465/495 e 485/485 e afirmam 461.35 e 480.0.

**Efeito.** Quem tomar o nome de exibição como especificação reproduz valores errados.

**Na calculadora-rtc.** Seguem-se as asserções, que são o que o teste verifica; os 30 métodos do arquivo passam.

### 36. Asserções que aceitam valores diferentes do esperado

**Original.** O auxiliar `AssertUtils.isEqualByComparingTo` arredonda o valor obtido (*half even*) à escala do literal esperado antes de comparar. Com esperado `BigDecimal.ZERO` (escala 0), qualquer valor de módulo menor que 0.5 passa; com literal `"0.9"`, qualquer valor de 0.85 a 0.95. Esse padrão aparece em cenários de suspensão, alíquota zero e IBS municipal de 2026.

**Efeito.** Um valor esperado zero nesses testes prova apenas que o resultado é menor que 0.5. A escala e o arredondamento de apresentação só ficam fixados nos testes que comparam texto (regressão e `jsonPath` com texto).

**Na calculadora-rtc.** Literais de escala 0 são marcados como oráculo fraco no corpus e não contam como conferência; a escala é conferida pelos gabaritos de texto.

### 37. Testes de "HALF_UP" para um código que usa HALF_EVEN

**Original.** `ArredondamentoUtils` usa `RoundingMode.HALF_EVEN`. O Javadoc de `Teste_PedagioService_BuscarAliquotaPadrao` afirma escala 8 com HALF_UP, e o teste correspondente usa uma entrada sem empate na nona casa, em que os dois modos coincidem. Em `Teste_CalculoCbsIbsService_BuscarAliquotaPadrao`, a asserção sobre o modo é tautológica (`assertEquals(HALF_UP, scale() >= 0 ? HALF_UP : null)`).

**Efeito.** Os testes sugerem HALF_UP, mas nenhum distingue os modos. Um empate exato (por exemplo `0.123456785 / 100`) divergiria entre eles.

**Na calculadora-rtc.** HALF_EVEN, como o código. Os casos de empate estão nas deduções manuais do corpus (ver [verificacao.md](verificacao.md)).

### 38. Nomes de teste que não correspondem ao conteúdo

**Original.** Exemplos: `Teste_validacao_11_NomenclaturaException` espera status 2xx, e não erro; `deveLancarExcecaoQuandoErroGlobal5xx` usa o arquivo `entrada_com_erro_422.json`, que provoca um erro 4xx; um teste de compras governamentais nomeado para o Distrito Federal transferindo ao município usa os cenários de Estado; `ano2026_PisCofinsDeduzidos` usa o ano de 2027; testes de "totalizadores" de monofasia injetam o total no construtor em vez de calculá-lo. A política de gabarito citada pelos testes de regressão (`POLITICA_GABARITO.md`) não existe no repositório.

**Efeito.** O nome do teste não é guia confiável do comportamento; vale a asserção.

**Na calculadora-rtc.** O corpus registra a origem de cada valor por arquivo, método e linha, e usa a asserção, nunca o nome.
