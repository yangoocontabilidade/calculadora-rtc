# Engenharia reversa da calculadora oficial

Este documento descreve como o comportamento da calculadora oficial foi obtido e transformado em código JavaScript. O trabalho teve duas fases:

1. **Reimplementação fiel**, no [motor-rtc](https://github.com/yangoocontabilidade/motor-rtc-js), com o princípio de **reproduzir o que o software oficial faz, e não o que se entende que a lei determina**, para que a equivalência pudesse ser medida contra os gabaritos oficiais.
2. **Correção e complementação**, na calculadora-rtc, que parte do motor-rtc já verificado, corrige os defeitos documentados e acrescenta as alíquotas e os cálculos que a oficial não tem.

As etapas 0 a 10 abaixo são da primeira fase; nelas, "o motor" designa a implementação em JavaScript. A segunda fase está descrita ao final.

## Ponto de partida

A calculadora oficial do regime regular é uma API em Java 21 com Spring Boot. O cálculo combina:

- código Java (serviços de cálculo, serializadores, tratamento de erros);
- um banco SQLite gerado pelo Flyway a partir de scripts SQL versionados;
- expressões aritméticas gravadas no banco e avaliadas em tempo de execução com a biblioteca JEXL;
- `BigDecimal` com regras próprias de escala e arredondamento.

O motor reproduz as quatro partes.

## Auditoria do projeto oficial

O motor não foi escrito comparando respostas com a calculadora oficial em funcionamento; ela não chegou a ser compilada nem executada. O comportamento veio de uma auditoria do repositório oficial na revisão 1.6.1 (commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`), feita em etapas e documentada antes de qualquer implementação:

1. **Inventário.** Todos os arquivos do repositório foram listados e classificados (cerca de 980: código de produção, testes, recursos de teste, XSD, scripts SQL e documentação).
2. **Leitura do núcleo.** Preparação do item, cálculo de cada tributo, compras governamentais, montagem dos grupos de saída e totais, linha a linha.
3. **Leitura dos dados.** Os scripts SQL (um script base com cerca de 43 mil linhas e 58 migrações) foram lidos para entender o estado final de cada tabela, inclusive os scripts executados antes e depois das migrações.
4. **Catálogos.** Expressões de cálculo, tratamentos e classificações tributárias, consultas SQL e suas regras de vigência, erros e mensagens, formatos de serialização campo a campo.
5. **Especificação antes do código.** Cada fórmula e cada regra foi escrita com a referência ao arquivo e às linhas do código Java, e com o grau de certeza: confirmada no código, declarada em documentação ou teste, ou inferida.

Quando a documentação oficial e o código discordavam, valeu o código.

## Decisões que vieram da auditoria

- **Decimal com escala.** A escala dos valores aparece na saída (memória de cálculo, campos sem formatação própria), então um decimal comum não bastava: foi preciso reproduzir o `BigDecimal`, inclusive a forma textual com notação científica.
- **Avaliador de expressões próprio.** As 21 expressões dos dados usam só números, variáveis, as quatro operações e parênteses. Um avaliador de gramática restrita reproduz a semântica de precisão do original (divisão com 34 dígitos, arredondamento a 8 casas, variável isolada sem arredondamento) sem `eval`.
- **Dados reconstruídos.** Em vez de copiar um banco pronto (que não está no repositório), os scripts SQL oficiais são aplicados na ordem do Flyway e o estado final é exportado em JSON.
- **Comportamentos indeterminados.** O original processa itens e tributos em paralelo e usa conjuntos sem ordem em alguns pontos. Onde isso torna a saída variável, o motor fixa uma ordem que é um dos resultados possíveis do original.
- **Defeitos identificados.** Alguns comportamentos do original são claramente acidentais: uma mensagem de erro com `s%` no lugar de `%s`, que faz a formatação falhar e vira erro interno; uma data de atualização lida da coluna errada nas consultas de Imposto Seletivo; o valor diferido deduzido duas vezes. Na primeira fase, o motor os reproduziu, para que a equivalência com a oficial fosse verificável; na segunda, a calculadora-rtc os corrigiu.

## Implementação por camadas

A ordem seguiu as dependências, para que cada camada fosse verificada antes da seguinte: primeiro a aritmética decimal, depois os dados, as expressões, o cálculo de um tributo, a operação inteira e, por fim, as interfaces (contrato JSON, bases e pedágio, dados abertos e XML). A lista de entregas de cada etapa está no [ROADMAP do motor-rtc](https://github.com/yangoocontabilidade/motor-rtc-js/blob/main/ROADMAP.md); a seção seguinte resume o que cada uma revelou.

## O que cada etapa revelou

### Etapa 0: auditoria da calculadora oficial

Foram produzidos o inventário do repositório, a leitura do núcleo de cálculo, os catálogos (expressões, tratamentos, consultas, erros) e a documentação que serviu de especificação ao motor. A auditoria mostrou que boa parte do comportamento não está no Java: as fórmulas são textos gravados no banco, e o banco só existe depois de aplicados os scripts SQL. Também mostrou que a escala dos decimais é parte visível da saída. Como a calculadora oficial não foi executada, a referência para conferir o motor ao final seriam os valores esperados que o próprio repositório oficial traz nos testes. A leitura detalhada encontrou pontos em que a documentação oficial descreve uma coisa e o código faz outra, e a documentação da auditoria foi corrigida conforme o código.

### Etapa 1: preparação e corpus de verificação

Foram criados o pacote (módulos ECMAScript, sem dependências, executor de testes nativo) e o corpus de verificação: 851 valores esperados extraídos das asserções dos testes Java, cada um com arquivo, método e linha de origem, 121 recursos de teste com hash SHA-256 e 14 deduções manuais de casos-limite. A extração revelou que nem todo valor esperado prova o que parece: 77 deles são comparados pelo original depois de arredondar o resultado à escala do literal, e um literal de escala 0 só prova uma faixa de valores. Esses foram marcados como oráculos fracos. Alguns nomes de cenário (`@DisplayName`) contradizem as próprias asserções; valeu a asserção. Na conferência das deduções, dois valores digitados errados nos esperados foram encontrados e corrigidos, e três afirmações da documentação da auditoria se mostraram imprecisas (por exemplo, a dupla subtração do diferimento só zera o tributo devido com percentual a partir de 0.50).

### Etapa 2: módulo numérico

Foram implementados o tipo `Decimal` (inteiro com escala), a política de precisão interna e a formatação de moeda, alíquota e quantidade. O ponto central foi reproduzir não só o valor, mas a escala que cada operação do `BigDecimal` produz, porque ela aparece na memória de cálculo e em campos sem formatação própria. Os casos-limite de arredondamento e de divisão com 34 dígitos não têm oráculo nos testes oficiais e foram deduzidos à mão pelas regras do `BigDecimal`. Um erro foi cometido no próprio teste do motor: ele esperava que `multiplicarPorCem('0.12345678')` resultasse em `12.345678`, mas o original multiplica por 100 e mantém a escala 8, dando `12.34567800`. O teste foi corrigido; o módulo, que já seguia o Java, não foi alterado.

### Etapa 3: dados fiscais e consultas

Os dados foram gerados aplicando os scripts SQL oficiais, na ordem do Flyway, com o SQLite embutido do Node, e cada uma das 54 tabelas foi gravada em JSON com hash e procedência. A dificuldade principal foi o modo de transação do Flyway: dentro de uma transação, o SQLite ignora `PRAGMA foreign_keys`, e o efeito desse comando sobre as migrações não pode ser observado sem executar o processo oficial. A escolha do modo alterou o estado final (em um dos modos, as migrações falham e os dados terminam com 26 expressões distintas em vez de 21). Por isso o gerador tem modos, e o padrão é o único que aplica todos os scripts sem falha e reproduz o estado descrito pelos próprios comentários dos scripts. Os carimbos `datetime('now')` de cinco migrações dependem do relógio da geração e foram gravados como nulos, para que duas gerações deem hashes idênticos. O módulo de consulta reproduz as regras de vigência, de prefixo de NCM e NBS e as junções internas implícitas do JPQL, que descartam linhas sem vínculo. A equivalência com um banco gerado pelo processo oficial continua não provada.

### Etapa 4: avaliador de expressões

Foi escrito um analisador próprio para a gramática restrita das 21 expressões dos dados. A leitura do original mostrou detalhes que não aparecem nas fórmulas: a divisão usa 34 dígitos significativos e só depois o resultado é reduzido à escala 8, e uma expressão que é apenas o nome de uma variável devolve o valor sem arredondar, com a escala da entrada. Esse atalho explica, por exemplo, por que a base do Imposto Seletivo pode sair como `200`, sem casas decimais. Os 21 textos reais e os cinco casos do teste do avaliador original foram conferidos.

### Etapa 5: cálculo de um tributo

Foram implementados os estágios de cálculo de CBS, IBS estadual, IBS municipal e Imposto Seletivo, com os seis tipos de alíquota, redução, diferimento e compra governamental. Dos 261 valores esperados candidatos, 178 foram conferidos e passam; os demais ficaram fora por serem de testes desativados, oráculos fracos ou cenários que alteram a entrada. Vários comportamentos acidentais do original foram confirmados no código e reproduzidos: o valor diferido subtraído duas vezes, a alíquota do Imposto Seletivo sempre zero porque o cálculo está comentado, a base negativa convertida em zero de escala 0 e um ramo de monofasia com constantes fixas que é inalcançável com os dados atuais, porque todos os tratamentos de monofasia interrompem o cálculo antes. Onde o original falha por referência nula, o motor também falha; o tipo do erro difere, mas o fato de falhar é o mesmo.

### Etapa 6: item, operação, observabilidade e memória de cálculo

Foram implementados a preparação do item, a orquestração dos tributos, o grupo IBS/CBS, a compra governamental, os totais, os dois modos de execução e a memória de cálculo. A regressão oficial de 262 itens ficou idêntica: 5.056 campos sem diferença e 738 textos de memória iguais, embora o teste oficial não compare a memória. Alguns comportamentos do original foram reproduzidos de propósito: a consulta do percentual de transferência da CBS é feita sempre, mesmo sem compra governamental; o grupo `gTribRegular` é encadeado e sai nulo se o IBS estadual ou o municipal não o trouxer; o total da monofasia não desconta o diferimento; e o aviso de dados simulados nunca detecta compra governamental. A memória revelou que, com desoneração, o cálculo usa um vínculo de tratamento e a memória usa outro. Em vários pontos a documentação oficial e a da auditoria divergiam do código (por exemplo, sobre quais campos o grupo de tributação regular leva); em todos, seguiu-se o código.

### Etapa 7: contrato de entrada e saída

A serialização passou a ser feita por um esquema das classes do resultado, com a forma de cada campo tirada da anotação de serialização, e não do nome do campo, critério provisório usado até então nos testes. A contagem do esquema (57 campos de moeda, 26 de alíquota, 4 de quantidade) foi conferida contra a varredura das anotações do original. O texto JSON ficou idêntico ao gabarito de 262 itens, inclusive na ordem dos campos. O leitor de JSON preserva a escala de cada número e tem um analisador próprio para ambientes em que o `JSON.parse` não dá acesso ao texto de origem dos números; sem ele, a escala se perderia sem aviso. A validação de estrutura, ligada por padrão como no controlador original, mudou o resultado esperado de uma entrada de teste: o município 12000130 passou a ser barrado com VAL-006, antes da consulta, em vez de REG-019; esse é o comportamento do original com a validação ativa. As mensagens padrão do provedor de validação não constam do repositório e não puderam ser confirmadas. O erro CAL-012 passou a reproduzir a falha de formatação da mensagem original (`s%` no lugar de `%s`), que no original vira erro interno.

### Etapa 8: bases de cálculo e pedágio

Os testes de controlador Java dessas funcionalidades são lidos do repositório oficial por um extrator e refeitos no motor: 50 métodos e 141 expectativas. O extrator falha diante de uma construção que não reconhece, para que nenhum caso seja ignorado, e uma alteração proposital no cálculo derrubou 17 casos, o que mostra que a conferência não é vazia. A leitura dos exemplos revelou que os componentes da base unificada usam `@JsonUnwrapped` e chegam no mesmo nível dos demais campos do JSON, o que a auditoria não registrava. Uma premissa da própria auditoria estava errada: supunha-se que uma extensão negativa tornaria negativo o total do pedágio; o teste mostrou que as frações dos trechos somam 1 qualquer que seja o sinal, e o total é sempre base vezes alíquota. Um teste do motor com expectativa errada, sobre base negativa com a validação desligada, também foi corrigido conforme o código.

### Etapa 9: consultas de dados abertos

Foram implementadas as 33 consultas, com as consultas SQL reescritas como laços e a mesma conversão de parâmetros e os mesmos erros do original. O extrator de testes passou a ler requisições GET e comparadores Hamcrest. Na primeira versão ele perdia métodos sem avisar: `@DisplayName` com parênteses, métodos auxiliares sem anotação de teste e arquivos com fim de linha CRLF. Isso levou a uma conferência independente da contagem de métodos de cada arquivo. Ao final, 156 casos e 347 expectativas passam, e mutações propositais no código derrubaram 20 casos. Também foram reproduzidas falhas silenciosas do original, como a data de atualização lida da coluna errada nas consultas de Imposto Seletivo, que por isso sempre sai omitida.

### Etapa 10: geração de XML

Foram implementados os grupos de tributação dos sete documentos de geração. A primeira tentativa gerava o XML a partir dos valores internos do cálculo, com escala 8, e a comparação com os exemplos mostrou que o original gera a partir do ROC em JSON, já formatado: cada número é lido como `BigDecimal` e escrito sem reformatação. A geração passou a atravessar o contrato de saída, e o XML de cada documento ficou idêntico ao exemplo oficial. O recuo da saída formatada segue os exemplos oficiais (2 espaços), e não o padrão presumido da implementação JAXB (4 espaços), porque os exemplos são a única evidência disponível.

### Em todas as etapas

Nenhum valor esperado foi usado para escrever o cálculo. Quando um teste falhou, a causa foi procurada no código Java, e a correção foi feita no motor, no teste ou na documentação da auditoria, conforme o lado que divergia do original.

## Verificação contra os gabaritos oficiais

Com o motor construído a partir da auditoria, a equivalência foi medida contra o que o próprio repositório oficial declara como esperado:

- os valores escritos nas asserções dos testes Java;
- os arquivos de saída esperada (como o gabarito da regressão de 262 itens e os exemplos de XML);
- os testes de controlador, cujas requisições e expectativas são lidas e refeitas no motor;
- exemplos da documentação oficial.

Onde não havia oráculo (casos-limite de arredondamento e precisão), os resultados foram deduzidos à mão pelas regras do `BigDecimal` e recalculados pelo módulo numérico. Os valores esperados servem apenas de gabarito: quando um teste falha, a causa é procurada no código Java, e o cálculo nunca é ajustado a partir do valor esperado. Detalhes em [verificacao.md](verificacao.md).

## Segunda fase: a calculadora-rtc

Com o motor verificado contra todos os gabaritos oficiais, cada defeito documentado na auditoria virou uma correção própria, com um teste que registra o comportamento oficial e o corrigido. A ordem foi a do risco: primeiro o cálculo (diferimento, base por componentes, compra governamental, tributação regular), depois as validações, os erros e as consultas, e por fim as implementações novas (alíquotas embutidas, Imposto Seletivo pelo NCM, alíquota fixa e monofasia).

As alíquotas foram levantadas nas fontes primárias: o texto da LC 214/2025, o Acórdão TCU 2933/2026, a Resolução CGIBS 14/2026, a MP 1.399/2026 e a Portaria MF 3.074/2026. Cada valor embutido cita a fonte e a situação, e as projeções são recalculadas por teste a partir das premissas.

A implementação da monofasia mostrou que o ramo, inalcançável na oficial, tinha outros três defeitos que só aparecem quando ele é exercitado: o cálculo descartado pelo indicador da situação tributária, o arredondamento antecipado do volume de biocombustível e o total negativo com diferimento integral (ver [achados.md](achados.md)).

Depois de cada correção, a suíte completa foi executada com o clone oficial, e a regressão de 262 itens continuou idêntica ao gabarito.

## O que essa abordagem não garante

- Casos que nenhum teste oficial cobre (por exemplo, classificações sem valor esperado próprio) estão verificados só pela implementação das regras gerais.
- Comportamentos que dependem do ambiente de execução do original (idioma da JVM nas mensagens de validação, recuo do XML formatado) foram inferidos e estão listados em [limitacoes.md](limitacoes.md).
- As correções e as alíquotas não têm gabarito oficial: são verificadas por testes com valores deduzidos da legislação.
- A forma mais forte de confirmação é comparar os resultados com os de cenários oficiais novos, que não serviram de base ao desenvolvimento.

## Auditoria completa

A auditoria da calculadora oficial que serviu de especificação ao motor e à calculadora-rtc (inventário, fórmulas, regras, achados, pendências e matrizes de rastreabilidade) está publicada como um repositório próprio: [auditoria-rtc-regime-regular](https://github.com/yangoocontabilidade/auditoria-rtc-regime-regular).
