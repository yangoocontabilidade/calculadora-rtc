# Decisões de projeto

Este documento registra as decisões que definem a forma da calculadora-rtc, com o contexto de cada uma, as alternativas avaliadas e as consequências aceitas.

As decisões 1 a 21 vêm do [motor-rtc](https://github.com/yangoocontabilidade/motor-rtc-js), cujo objetivo é dar os mesmos resultados da calculadora oficial do regime regular, versão 1.6.1 (commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`). A calculadora-rtc parte dele com outro objetivo: calcular corretamente e sem exigir alíquotas, mantendo o contrato da API oficial. Por isso, as decisões herdadas valem com as alterações indicadas em cada uma, e as decisões 22 a 30 são próprias da calculadora-rtc. Nas decisões herdadas, "o motor" designa a implementação em JavaScript, comum aos dois projetos.

A visão geral dos módulos está em [arquitetura.md](arquitetura.md), e o método de obtenção do comportamento, em [engenharia-reversa.md](engenharia-reversa.md).

## 1. Decimal próprio sobre `BigInt`

**Contexto.** A calculadora oficial calcula com `BigDecimal`. A escala de cada valor (o número de casas decimais) não é só um detalhe interno: aparece na saída, por exemplo na memória de cálculo, que usa `toString` e exibe valores como `0E-8`. O conjunto de operações usado é pequeno: soma, subtração, multiplicação, divisão por 100, uma divisão geral com 34 dígitos significativos e arredondamento *half even*, arredondamento a escala fixa, comparação e formatação. Não há raiz, potência nem conversão para `double`.

**Opções consideradas.**
- `Number` do JavaScript: descartado, porque o ponto flutuante binário não representa a maior parte dos valores decimais e não guarda escala.
- Biblioteca decimal de terceiros: exigiria conferir, caso a caso, se a divisão respeita os 34 dígitos com *half even*, se a multiplicação não arredonda implicitamente e se a escala resultante de cada operação coincide com a do `BigDecimal`. Acrescentaria também uma dependência.
- Módulo próprio que representa cada valor como um par (inteiro `BigInt` não escalado, escala), o mesmo modelo do `BigDecimal`.

**Decisão.** Módulo próprio (`src/numerico`), sem biblioteca externa, com o tipo `Decimal` formado por inteiro `BigInt` e escala. As regras de escala do `BigDecimal` são reproduzidas literalmente: a soma usa a maior escala, o produto soma as escalas e o ajuste de escala fixa o valor. Nenhum valor que participe de multiplicação, arredondamento ou soma de totais passa por `Number`.

**Consequências.**
- A forma textual do `BigDecimal`, inclusive a notação científica, é reproduzível, o que sustenta as decisões 8 e 18.
- A semântica numérica fica concentrada num único lugar, explícita e testável. O módulo foi aceito depois de passar pelos casos de empate, de ordem de arredondamento e de divisão com 34 dígitos registrados nas deduções manuais (ver [verificacao.md](verificacao.md)).
- `BigInt` existe no Node.js e nos navegadores atuais, de modo que a escolha não restringe o ambiente além da decisão 5.
- Regras detalhadas em [precisao.md](precisao.md).

## 2. Três portas de entrada para números

**Contexto.** `JSON.parse` converte cada número em ponto flutuante binário e descarta a escala escrita (`1.50` vira `1.5`). No original, a entrada chega a campos `BigDecimal`. A configuração principal do desserializador não está no repositório oficial, então não é possível afirmar por leitura se ele preserva a escala do texto; preservá-la é o comportamento que reproduz o original nos dois casos. Os limites de domínio vêm das anotações `@Digits` dos modelos de entrada: base de cálculo com até 13 dígitos inteiros e 2 decimais, quantidade com até 11 e 4, alíquota nominal com até 3 e 4. Os componentes da base de cálculo unificada não têm limite de dígitos.

**Opções consideradas.**
- Aceitar apenas `Number`: simples para quem chama, mas perde a escala e, fora dos limites de domínio, o próprio valor.
- Aceitar apenas texto: preserva tudo, mas obriga quem chama a converter cada número.
- Oferecer mais de um caminho, todos convergindo para o `Decimal`.

**Decisão.** Três portas de entrada:
1. Texto decimal ou `Decimal` já construído, caminho recomendado para uso como biblioteca, que preserva toda a escala.
2. Leitor de JSON decimal (`lerJsonDecimal`), que entrega o texto literal de cada número sem passar por `Number`. É o caminho para o contrato JSON idêntico ao da API oficial, usado por `lerOperacaoJson`.
3. `Number` do JavaScript, aceito por conveniência, convertido pelo texto mais curto que o reproduz e recusado quando não é finito ou exige mais de 15 dígitos significativos.

**Consequências.**
- Os limites de domínio documentados cabem em 15 dígitos significativos, então a porta de `Number` é exata dentro deles. A escala escrita se perde nessa porta, o que só afeta a memória de cálculo, não o valor.
- O leitor de JSON decimal usa o acesso ao texto de origem do `JSON.parse` quando o ambiente o oferece e, nos demais, um analisador próprio que segue a gramática estrita do JSON. Os dois caminhos produzem o mesmo valor e a mesma escala nas entradas do corpus de verificação.
- O `Decimal` não tem limite de dígitos, o que cobre os campos sem `@Digits`. As validações de dígitos são reproduzidas onde o original as declara, com a mesma mensagem, e não são inventadas onde não existem.

## 3. Dedução do diferimento corrigida

**Contexto.** No cálculo de CBS e IBS do original, o valor diferido é subtraído do tributo calculado e, em seguida, o tributo devido é obtido a partir desse valor já reduzido, com uma nova subtração do valor diferido. O efeito fica oculto porque o percentual de diferimento é sempre 100% nos dados atuais, caso em que os dois caminhos levam a zero.

**Opções consideradas.**
- Reproduzir o comportamento do original, como faz o motor-rtc.
- Corrigir a dupla dedução.

**Decisão.** Corrigir. O tributo devido é o calculado menos o valor diferido, uma única vez, com piso zero, e o tributo calculado permanece o da operação. O trecho fica isolado numa função própria (`deduzirDiferimento`).

**Consequências.**
- Com os dados atuais, em que o diferimento é sempre de 100%, o resultado é igual ao do original.
- Com um percentual parcial, o devido passa a ser o correto: 40% de diferimento sobre 100 resultam em devido de 60, e não de 20.
- O comportamento está descrito em [calculo.md](calculo.md) e coberto por teste.

## 4. Redutor de compra governamental como dado versionado

**Contexto.** As migrações oficiais inserem um redutor de 50 e uma linha de 0.0 para 2026, depois apagam a linha de 50 e retiram o fim de vigência da linha de 0.0, que fica sem término. Nenhum script, nem o `CHANGELOG.md`, nem o `ROADMAP.md` do projeto oficial marca esse valor como provisório; o roadmap oficial apenas anuncia evolução futura no tratamento das compras governamentais.

**Opções consideradas.**
- Fixar o valor no código do motor.
- Tratar o redutor como dado, consumido da mesma tabela que o original consulta.

**Decisão.** O redutor é um dado versionado. O motor reproduz o estado da versão 1.6.1: 0.0, com início em 2026-01-01 e sem fim.

**Consequências.**
- Se a Receita Federal publicar outro valor, a atualização é uma troca de dados, sem mudança de código.
- A pergunta normativa (qual percentual a legislação prevê a partir de 2027) fica fora do escopo do motor, que reproduz o comportamento implementado.

## 5. Biblioteca ES2022 para Node.js 22+ e navegador

**Contexto.** O resultado do original depende só da entrada, da data contida nela, do banco de dados e de configurações. Não há relógio, localidade, cache ou concorrência que altere valores. O motor pode, portanto, ser uma função pura das entradas e dos dados, utilizável em qualquer aplicação.

**Opções consideradas.**
- Serviço HTTP equivalente à API oficial.
- Biblioteca acoplada ao Node.js.
- Biblioteca sem dependências, executável no servidor e no navegador, com o acesso aos dados atrás de uma interface injetável.
- Para a tipagem: TypeScript com etapa de compilação, ou JavaScript com tipos em JSDoc.
- Para os testes: um executor de terceiros, ou o executor nativo do Node.js.

**Decisão.**
- Módulos ECMAScript puros no nível ES2022, sem dependências e sem transpilação. Nenhum recurso exclusivo do Node.js ou do DOM no núcleo.
- Node.js 22.12 ou superior (`engines` do `package.json`), versão a partir da qual `require` carrega módulos ECMAScript, e versões atuais dos navegadores. Não se mantém compatibilidade com ambientes sem `BigInt`.
- Tipos declarados em comentários JSDoc, com o compilador do TypeScript previsto apenas como verificador, sem gerar código.
- Testes com o executor nativo (`node --test`).
- Sem interface, sem painel e sem servidor HTTP. Funções como `paraRespostaDeErro` e `consultarDadosAbertos` devolvem o mesmo corpo que a API oficial, para quem quiser expor o motor por HTTP.

**Consequências.**
- A única parte que importa `node:fs` é `calculadora-rtc/dados/arquivos`, fora da exportação principal de `calculadora-rtc/dados`. No navegador, os dados entram por uma fonte em memória (ver [dados.md](dados.md) e [uso.md](uso.md)).
- A verificação do manifesto dos dados usa Web Crypto, disponível nos dois ambientes.
- O projeto não tem etapa de build para executar o motor. A verificação de tipos com o compilador do TypeScript ainda não foi feita (ver [limitacoes.md](limitacoes.md)).

## 6. XML como módulo opcional e validação XSD fora do motor

**Contexto.** O XML do original é derivado do resultado já calculado e não influencia nenhum valor tributário. A validação exige um validador XSD 1.0 completo para 129 arquivos de esquema, recurso que o navegador não oferece de forma nativa.

**Opções consideradas.**
- Incluir geração e validação de XML no núcleo.
- Gerar XML num módulo opcional e deixar a validação para um módulo separado, voltado ao servidor.

**Decisão.** O núcleo não depende de XML. A geração do grupo de tributação é o módulo opcional `calculadora-rtc/xml`, para os sete documentos que o original gera. A validação contra XSD fica fora do motor nesta versão e, quando for feita, será um módulo separado.

**Consequências.**
- Quem usa só o cálculo não carrega nada relacionado a XML.
- O motor gera o XML, mas não o valida (ver [limitacoes.md](limitacoes.md)). A forma do texto gerado segue as decisões 18 e 19.

## 7. Sistema de erros idêntico, com ordem fixada onde o original é indeterminado

**Contexto.** Quem troca a API oficial pelo motor precisa receber os mesmos erros. O original associa cada exceção a um tipo de problema pela classe exata, sem herança, com códigos (`REG-`, `CAL-`, `VAL-`), títulos, mensagens e situações HTTP próprios. Em alguns pontos o original é indeterminado: os itens do modo normal são processados em paralelo, os avisos da base unificada vêm de um conjunto sem ordem (`Set.of`) e as violações de estrutura vêm de um conjunto sem ordem do provedor de validação.

**Opções consideradas.**
- Criar um sistema de erros próprio, mais simples.
- Reproduzir o sistema do original e, onde ele é indeterminado, escolher uma ordem que seja um dos resultados possíveis do original.

**Decisão.** Reproduzir o sistema de erros. O catálogo é dado do motor, indexado por um identificador por classe de exceção do original, o que preserva a resolução pela classe exata. Mesmos códigos, mensagens, tipos de problema, situações HTTP, estados de item da observabilidade e precedência entre validação de estrutura e erros de domínio. Ordens fixadas:
- modo normal com vários itens inválidos: o erro do primeiro item na ordem de entrada;
- avisos da base unificada: a ordem de declaração dos componentes;
- violações de estrutura: a ordem de declaração dos campos e das regras;
- falha em mais de um trecho do pedágio: a do primeiro trecho;
- empates de ordenação nas consultas de dados abertos: a ordem das tabelas.

**Consequências.**
- Cada ordem fixada é uma das que o original pode produzir, portanto não contradiz o comportamento observável. As escolhas estão listadas em [limitacoes.md](limitacoes.md).
- As exceções concretas que o original declara, mas nunca lança, ficam no catálogo marcadas como inalcançáveis, para manter a numeração e a correspondência com o original.
- No modo de observabilidade, cada item tem no máximo um erro de domínio, e só itens calculados ou simulados entram nos totais, como no código do original.
- O contrato de erros está em [contrato.md](contrato.md).

## 8. Memória de cálculo com a escala do original

**Contexto.** A memória de cálculo é um texto montado a partir de modelos gravados nos dados, com os valores escritos por `BigDecimal.toString`. Por isso exibe a escala de cada valor e, em certos casos, notação científica (`0E-8`, `1E-8`). No original, a montagem depende da configuração `application.memoriacalculo.enabled`, que o perfil distribuído habilita.

**Opções consideradas.**
- Normalizar o texto para leitura humana (por exemplo, sempre com duas casas).
- Reproduzir o texto do original, inclusive a forma textual de cada valor.

**Decisão.** Reproduzir o texto do original. Como o `Decimal` acompanha a escala (decisão 1), o custo da fidelidade é praticamente nulo. A comparação de equivalência da memória de cálculo é textual e exata. A configuração do original vira a opção `montarMemoria` do cálculo: o padrão monta o texto do original, `null` desliga a memória e uma função própria substitui o texto padrão.

**Consequências.**
- Os 738 textos de memória da regressão oficial de 262 itens saem idênticos (ver [verificacao.md](verificacao.md)).
- Um texto normalizado, se desejado, será uma melhoria opcional, sem substituir o texto original como padrão.

## 9. Regras tributárias como dado

**Contexto.** As fórmulas de cada tratamento tributário estão nos dados oficiais como texto e são avaliadas em tempo de execução pela biblioteca JEXL. Nos dados da versão 1.6.1 há 21 textos distintos, que usam 4 operadores, 5 literais e 17 variáveis. O avaliador do original opera em modo estrito (variável ausente é erro), divide com 34 dígitos significativos, arredonda o resultado a 8 casas e devolve sem arredondamento uma expressão que é só o nome de uma variável.

**Opções consideradas.**
- Traduzir cada expressão para código JavaScript.
- Avaliar as expressões com `eval` ou `Function`.
- Manter as expressões como dado e avaliá-las com um avaliador próprio de gramática restrita.

**Decisão.** As expressões continuam nos dados versionados e são avaliadas pelo módulo `calculadora-rtc/expressoes`, que aceita números, variáveis, as quatro operações e parênteses, sem `eval`, com a semântica de precisão do original. A escolha de qual expressão aplicar e as guardas contra expressão vazia ou nula ficam no código e reproduzem o original, inclusive a ausência de guarda para a base e para o tributo calculado.

**Consequências.**
- Uma mudança de fórmula publicada pela Receita Federal é uma troca de dados.
- Cada estágio do cálculo monta o mapa de variáveis do original. Uma variável fora do estágio faz a avaliação falhar, como no modo estrito; as variáveis que o original declara, mas nunca preenche, valem zero.
- Expressões com símbolos fora da gramática são recusadas com erro identificável, sem assumir zero.

## 10. Licença MIT e redistribuição dos dados

**Contexto.** A calculadora precisa das tabelas fiscais do repositório oficial (alíquotas, classificações, tratamentos, NCM, NBS, municípios, vigências), convertidas em arquivos próprios. O repositório oficial é distribuído sob a licença MIT, com direitos autorais da Receita Federal do Brasil, que permite copiar, modificar e distribuir desde que o aviso de direitos autorais e a permissão acompanhem as cópias. A calculadora-rtc acrescenta alíquotas levantadas em publicações oficiais e os dados curados da base dados-reforma-tributaria.

**Opções consideradas.**
- Não distribuir dados e exigir que cada usuário os gere.
- Distribuir os dados derivados do repositório oficial com a procedência declarada e acrescentar os dados próprios em arquivos separados.

**Decisão.**
- A calculadora adota a licença MIT.
- As tabelas do repositório oficial são distribuídas sem alteração, com a procedência exata no `NOTICE`, no `dados/NOTICE.md` e no campo `procedencia` de cada arquivo.
- As alíquotas próprias da calculadora ficam em arquivos separados, fora do manifesto das tabelas oficiais, e cada valor cita a fonte primária.
- Os dados curados da base dados-reforma-tributaria, também sob MIT, ficam em `dados/reforma`.

**Consequências.**
- A calculadora funciona sem etapa de geração por parte de quem a usa.
- As tabelas oficiais continuam conferíveis pelo SHA-256 do manifesto, e o que é próprio da calculadora fica identificável.
- Os termos de uso das fontes primárias de NCM, NBS e municípios não foram verificados. Esta é uma leitura técnica da licença, não um parecer jurídico.

## 11. Contrato de entrada e saída igual ao da API oficial

**Contexto.** Para que o motor substitua a chamada à API sem mudar o restante do sistema, a entrada e a saída precisam ter os mesmos campos, a mesma forma e a mesma ordem. No original, a forma de cada campo de saída vem da anotação de serialização da classe (moeda, alíquota, quantidade, CST, classificação, unidade) e a ordem vem de `@JsonPropertyOrder`.

**Opções consideradas.**
- Formatar os campos pelo nome, por convenção.
- Definir um contrato próprio, mais idiomático em JavaScript.
- Descrever o resultado por um esquema por classe, com a forma de cada campo tirada da anotação do original.

**Decisão.** Esquema por classe (`src/contrato/esquema-roc.js`), com os grupos e campos na ordem do original e a forma de cada campo conforme a anotação. As informações que a calculadora-rtc acrescenta ficam fora do resultado (decisão 24). Campos nulos são omitidos, `calculoSimulado` é sempre escrito, valores negativos em campos formatados são recusados com a mensagem do original. O texto JSON faz parte da equivalência, inclusive a ordem dos campos. As mensagens padrão das violações de estrutura, que no original vêm do provedor de validação e do idioma da JVM, ficam numa tabela substituível, com português do Brasil por padrão.

**Consequências.**
- O JSON produzido para a regressão oficial de 262 itens é idêntico ao gabarito, caractere por caractere.
- A contagem de formas do esquema é conferida por teste contra as anotações do original.
- Os textos das mensagens padrão de validação são inferidos e estão listados em [limitacoes.md](limitacoes.md). Detalhes do contrato em [contrato.md](contrato.md).

## 12. Dados gerados pela aplicação dos scripts oficiais

**Contexto.** O banco SQLite da calculadora oficial não está no repositório. Ele é gerado pelo Flyway a partir de um script base, de 58 migrações e de scripts executados antes e depois delas; o script posterior às migrações recria tabelas e altera valores. O estado final de cada tabela depende de toda essa sequência.

**Opções consideradas.**
- Copiar um banco já gerado, que não faz parte do repositório oficial.
- Transcrever à mão o estado final a partir da leitura dos scripts.
- Aplicar os próprios scripts, na ordem do Flyway, num SQLite temporário e exportar o estado final.

**Decisão.** O gerador `ferramentas/gerar-dados.js` aplica os scripts oficiais sem alterá-los, na ordem do Flyway, com o SQLite embutido do Node.js, e grava um JSON por tabela. Colunas `REAL` são lidas como texto dentro do próprio SQLite, sem passar por `Number`. O modo de transação padrão (`hibrido`) executa cada migração numa transação e os `PRAGMA foreign_keys` fora dela, que é a condição para os scripts produzirem o estado esperado. Carimbos gerados no momento da execução (`datetime('now')`) são gravados como nulos. `MANIFESTO.json` registra a contagem de linhas e o SHA-256 de cada arquivo.

**Consequências.**
- Duas gerações consecutivas produzem arquivos idênticos.
- Os decimais ficam na forma em que o original os lê de uma coluna `REAL` (por exemplo `"60.0"`); a escala escrita nos scripts (`0.90`) não sobrevive ao armazenamento e não é recuperável.
- A equivalência com um banco gerado pelo processo oficial não foi comparada diretamente; o gerador oferece também os modos `transacional` e `automatico`, e todas as verificações do projeto passam com o padrão. Ver [dados.md](dados.md).

## 13. Validação de estrutura ligada por padrão e desligável

**Contexto.** No modo normal, o controlador oficial valida o corpo com as anotações dos modelos de entrada antes de chamar o serviço e responde 400 com "Campos inválidos.". No modo de observabilidade, a validação é feita por programa: violações globais interrompem a operação e violações de um item marcam só esse item. Os testes de serviço do repositório oficial chamam o serviço diretamente, sem essa validação.

**Opções consideradas.**
- Não validar a estrutura e deixar só as validações de domínio.
- Validar sempre.
- Validar por padrão, com uma opção para desligar.

**Decisão.** A validação de estrutura fica ativa por padrão nos dois modos. A opção `validador: null` desliga a validação do cálculo da operação, e `validar: false` desliga a das bases de cálculo e do pedágio, o que equivale à chamada direta ao serviço do original.

**Consequências.**
- Com a validação ligada, o motor responde como a API. Por exemplo, no modo de observabilidade, um código de município acima do limite declarado no modelo de entrada é barrado na estrutura (VAL-006) antes da consulta ao município; com a validação desligada, o mesmo caso chega à consulta e termina em REG-019, como na chamada direta ao serviço.
- Os testes de serviço do original podem ser reproduzidos sem adaptação.

## 14. Validador de estrutura genérico

**Contexto.** A validação de estrutura é necessária no cálculo da operação (8 modelos de entrada), nas bases de cálculo (6 modelos) e no pedágio. Em todos os casos a semântica é a das mesmas anotações (`@NotNull`, `@NotEmpty`, `@Size`, `@Pattern`, `@Min`, `@Max`, `@PositiveOrZero`, `@DecimalMin`, `@DecimalMax`, `@Digits`), com validação em cascata dos grupos marcados com `@Valid`.

**Opções consideradas.**
- Escrever a validação de cada modelo à mão.
- Um validador genérico, dirigido por tabelas de regras transcritas das anotações de cada modelo.

**Decisão.** O módulo `calculadora-rtc/validacao` implementa a semântica de cada anotação uma única vez. Cada módulo de entrada declara as regras dos seus modelos na ordem de declaração dos campos e das anotações do original. As mensagens vêm de uma tabela substituível (`criarValidadorDeEstrutura({ mensagens })`), com português do Brasil por padrão e uma tabela em inglês.

**Consequências.**
- Uma correção de semântica (por exemplo, a contagem de dígitos de `@Digits` depois de retirar zeros à direita) vale para todos os modelos.
- A transcrição de um modelo novo é uma tabela, não código.
- A ordem das violações resultante é a fixada na decisão 7.

## 15. Execução sequencial e entrada não alterada

**Contexto.** O original processa os itens do modo normal com `parallelStream`, os tributos de cada item com tarefas assíncronas e os itens da observabilidade com threads virtuais. Além disso, altera o objeto recebido (quantidade e unidade padrão, bases derivadas, UF da operação).

**Opções consideradas.**
- Reproduzir o paralelismo com recursos do ambiente (por exemplo, *workers*).
- Calcular em sequência e trabalhar sobre cópias da entrada.

**Decisão.** Itens e tributos são calculados em sequência: no item, Imposto Seletivo, depois CBS, IBS estadual e IBS municipal. A entrada recebida não é alterada; o motor trabalha sobre cópias.

**Consequências.**
- A soma de valores é exata e os cálculos dos itens são independentes, então o resultado numérico não depende da ordem de execução. A ordem dos objetos na saída segue o número do item, como no original.
- Dentro do item, a falha relatada é a mesma do original: quando mais de um tributo falha, o original relança a exceção da tarefa mais à esquerda, que é a que a sequência produz. Entre itens, vale a ordem fixada na decisão 7.
- Reutilizar o mesmo objeto de entrada em duas chamadas dá o mesmo resultado, o que não é garantido no original.

## 16. Falhas técnicas do original como erros nativos do JavaScript

**Contexto.** Em alguns caminhos o original falha com exceções técnicas, sem tratamento próprio: referência nula e falhas aritméticas. Esses caminhos não têm código de erro no catálogo.

**Opções consideradas.**
- Criar códigos de erro próprios para essas situações.
- Ignorar o caso e seguir com valor padrão.
- Falhar no mesmo ponto, com um erro nativo do JavaScript.

**Decisão.** Onde a falha não decorre de defeito corrigido, a calculadora falha no mesmo ponto do original, com `TypeError` ou com o erro aritmético do módulo numérico. Não inventa código de erro nem segue com valor padrão. Onde a falha decorria de defeito corrigido (por exemplo, a compra governamental com um tributo não calculado, ou a expressão inválida, hoje `CAL-008`), vale a correção.

**Consequências.**
- Nenhuma situação passa a produzir resultado com valor presumido.
- Situações que o original recusa por falta de implementação passam a produzir resultado só quando a calculadora-rtc implementa o cálculo com regra documentada (decisões 26 e 27).

## 17. Mensagem de CAL-012 corrigida

**Contexto.** A mensagem da exceção associada a CAL-012 (tributo da situação tributária não encontrado) contém `s%` no lugar de `%s`. Pela especificação do formatador do Java, a montagem da mensagem lança `IllegalFormatFlagsException` antes de a exceção de negócio existir, e a resposta vira erro interno.

**Opções consideradas.**
- Reproduzir o efeito observável da falha, como faz o motor-rtc.
- Responder o erro de negócio previsto.

**Decisão.** Responder `CAL-012` (404), com a mensagem "Tributo não encontrado para situação tributária com id ... e data ...".

**Consequências.**
- O caminho, alcançado na consulta do tributo de uma situação tributária sem vínculo vigente nos dados abertos, responde como um erro de entidade não encontrada.

## 18. XML gerado a partir do ROC formatado

**Contexto.** No original, o XML não nasce dos valores internos do cálculo: o endpoint recebe o resultado do cálculo (ROC) em JSON, lê cada número como `BigDecimal`, escreve-o com `toString()` sem reformatação e copia os campos para as classes do leiaute pelo nome.

**Opções consideradas.**
- Gerar o XML diretamente dos valores internos do motor.
- Gerar o XML a partir do ROC em JSON, como o original.

**Decisão.** `gerarXml(roc, tipo)` recebe o ROC como trafega em JSON, lê os números como `Decimal` e escreve a forma textual do `BigDecimal`. `gerarXmlDoResultado(resultado, tipo)` recebe o resultado do motor e o passa antes pelo contrato de saída. O leiaute é percorrido pelo tipo de cada documento, lendo do ROC o campo de mesmo nome.

**Consequências.**
- Os valores saem formatados como na resposta da API, e não com a escala interna de 8 casas.
- O XML de cada um dos sete documentos, gerado da entrada dos testes oficiais, é idêntico ao exemplo correspondente do repositório oficial.
- Campos do ROC sem lugar no leiaute são descartados, como no original. Conversões que nenhum exemplo oficial exercita estão listadas em [limitacoes.md](limitacoes.md).

## 19. Recuo do XML conforme os exemplos oficiais

**Contexto.** O original gera o XML com saída formatada do JAXB. A implementação JAXB costuma usar 4 espaços de recuo nessa saída, mas os exemplos de XML do repositório oficial usam 2 e coincidem com a saída do motor em todo o resto.

**Opções consideradas.**
- Usar 4 espaços, pelo comportamento usual da biblioteca.
- Usar 2 espaços, pelos exemplos oficiais.

**Decisão.** Recuo padrão de 2 espaços, com cabeçalho `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`, namespace na raiz e sem quebra de linha ao final, como nos exemplos. A opção `recuo` permite outro valor.

**Consequências.**
- A saída coincide com a única evidência disponível no repositório.
- O recuo real da resposta do original não foi confirmado e está listado em [limitacoes.md](limitacoes.md).

## 20. Dados abertos com rotas equivalentes

**Contexto.** O controlador de dados abertos do original oferece 33 consultas (`/calculadora/dados-abertos`), cada uma com caminho, parâmetros, conversão de parâmetros, respostas de erro e, em algumas, o cabeçalho de dados simulados. O motor não tem servidor HTTP (decisão 5).

**Opções consideradas.**
- Expor apenas funções de consulta, com assinaturas próprias.
- Oferecer, além das funções, um ponto de entrada que recebe o caminho e os parâmetros da rota oficial.

**Decisão.** `consultarDadosAbertos(servico, caminho, parametros)` aceita os caminhos e parâmetros do controlador oficial, com ou sem o prefixo `/calculadora/dados-abertos`, converte os parâmetros como o framework do original, devolve o corpo com os campos na ordem do original e o aviso de dados simulados nas rotas que o enviam. Parâmetro ausente ou inválido produz o mesmo erro do controlador.

**Consequências.**
- Os testes de controlador oficiais são reproduzidos a partir das próprias requisições, sem adaptação (ver [verificacao.md](verificacao.md)).
- Cabeçalhos de cache ficam a cargo de quem expõe o motor por HTTP. O campo `instance` que o framework do original pode acrescentar ao erro de parâmetro ausente não é incluído.

## 21. Arquivos oficiais lidos de um clone indicado por `CALCULADORA_OFICIAL`

**Contexto.** Parte da verificação compara o motor com arquivos do repositório oficial: o gabarito da regressão de 262 itens, os arquivos de teste de controlador, os exemplos de XML e as entradas dos testes. O gerador de dados também precisa dos scripts SQL oficiais.

**Opções consideradas.**
- Copiar todos esses arquivos para o repositório do motor.
- Baixá-los durante os testes.
- Lê-los de um clone local do repositório oficial, indicado por variável de ambiente.

**Decisão.** A variável `CALCULADORA_OFICIAL` aponta para um clone do repositório oficial no commit de referência. Os testes que dependem dele são pulados quando a variável não está definida. O gerador de dados aceita o caminho por `--oficial` ou pela mesma variável. Apenas cópias pequenas ficam no repositório do motor (`test/corpus/entradas`), conferidas por SHA-256 contra os originais quando o clone está disponível.

**Consequências.**
- `npm test` roda sem rede e sem o clone, com cobertura parcial.
- A verificação completa exige o clone no commit de referência, e toda contribuição deve passar com a variável definida (ver [verificacao.md](verificacao.md)).
- Não há duplicação dos arquivos oficiais que possa divergir da fonte.

## 22. Alíquotas embutidas, com situação explícita

**Contexto.** A partir de 2027 a calculadora oficial exige as alíquotas nominais na entrada, porque os dados oficiais não trazem alíquota de referência depois de 2026. A CBS de 2027 em diante e o IBS de 2029 em diante ainda não estão fixados, mas há cálculos oficiais (TCU e Comitê Gestor do IBS) que permitem estimá-los.

**Opções consideradas.**
- Manter as alíquotas obrigatórias na entrada.
- Embutir só as alíquotas fixadas em lei.
- Embutir alíquotas oficiais e projeções, rotulando cada uma.

**Decisão.** Embutir alíquotas oficiais e projeções em `dados/aliquotas-gerais.json`, com a metodologia e as premissas no próprio arquivo, e rotular cada uma (`OFICIAL`, `PROJECAO`). A alíquota informada na entrada prevalece, componente a componente, e a lei do ente registrada prevalece sobre a projeção a partir de 2029.

**Consequências.**
- A calculadora calcula e simula a transição sem que o usuário procure alíquotas.
- O item calculado com projeção sai como cálculo simulado, e o resultado informa a situação, a fundamentação e a fonte de cada alíquota.
- As projeções envelhecem: não há compromisso de atualização (ver o [aviso legal](../AVISO-LEGAL.md)), e a substituição de uma projeção por alíquota oficial é uma troca de dados.
- A metodologia está em [aliquotas.md](aliquotas.md).

## 23. Só o comportamento corrigido, sem modo de compatibilidade

**Contexto.** As correções mudam o resultado em relação à calculadora oficial em pontos específicos. Quem precisa do resultado exato da oficial, inclusive nos defeitos, tem o motor-rtc.

**Opções consideradas.**
- Uma opção para escolher entre o comportamento oficial e o corrigido.
- Só o comportamento corrigido.

**Decisão.** Só o comportamento corrigido. Cada correção tem teste e está descrita em [achados.md](achados.md), com o comportamento oficial correspondente.

**Consequências.**
- O código não carrega dois caminhos para cada ponto corrigido.
- A regressão oficial de 262 itens continua idêntica, porque nenhum dos seus itens passa por um defeito corrigido.

## 24. Contrato da API mantido; informações novas à parte

**Contexto.** As alíquotas aplicadas, a situação de cada uma e os dados da monofasia não têm lugar no resultado da API oficial (ROC). Acrescentar campos ao ROC quebraria quem compara o JSON com o da oficial ou gera o XML a partir dele.

**Opções consideradas.**
- Acrescentar os campos ao ROC.
- Devolver as informações novas ao lado do resultado.

**Decisão.** O resultado mantém exatamente o contrato oficial. `calcularOperacao` e `calcularTributosDetalhado` devolvem, ao lado dele, a lista `aliquotasAplicadas`, e `calcularTributos` continua devolvendo só o resultado. O grupo `combustivel` da entrada é o único campo de entrada novo, e só é exigido nos itens monofásicos.

**Consequências.**
- A serialização e a geração de XML não mudam.
- Quem quiser expor as alíquotas aplicadas por HTTP decide o formato (por exemplo, um campo próprio na resposta ou um cabeçalho).

## 25. Imposto Seletivo pelo NCM só quando não há ambiguidade

**Contexto.** A MP 1.399/2026 fixa alíquotas do Imposto Seletivo por produto, com efeitos a partir de 2027-02-02. Parte delas depende de dado que o NCM não traz: teor alcoólico, destaque Ex da TIPI, características de veículos. A incidência do imposto, por sua vez, é decidida pelo grupo `impostoSeletivo` da entrada e pelos dados oficiais.

**Opções consideradas.**
- Aplicar a alíquota a todo item com NCM tributado.
- Aplicar só quando o item traz o grupo do imposto e o NCM determina a alíquota sem ambiguidade.

**Decisão.** A alíquota automática vale só para o item com grupo `impostoSeletivo`, sem alíquota informada, com NCM completo e com regra inequívoca pelo prefixo mais longo. Os NCM ambíguos continuam exigindo a alíquota informada.

**Consequências.**
- A calculadora não escolhe entre duas alíquotas possíveis para o mesmo código.
- A situação `MP_EFEITOS_FUTUROS` e o cálculo simulado indicam que a medida provisória pode mudar.

## 26. Regimes de alíquota fixa distribuídos pelas referências

**Contexto.** A incorporação imobiliária e o parcelamento do solo pagam um montante fixo sobre a receita (2,08%, 0,53% e 3,65%), que a lei distribui entre CBS e IBS na proporção das alíquotas de referência (LC 214/2025, arts. 485 e 486). Na oficial, esses tratamentos têm ajuste e respondem erro de falta de implementação.

**Decisão.** A parcela de cada tributo é o total multiplicado pela referência do tributo e dividido pela soma das referências, com 8 casas, e entra no cálculo como alíquota do tributo. Em 2027 e 2028 as referências são a CBS sem a redução de 0,1 ponto e o IBS de 0,05% em cada esfera (art. 344, IV). Os demais tratamentos com ajuste continuam respondendo `CAL-007`.

**Consequências.**
- A soma das parcelas é o montante fixado em lei, conferida por teste em vários anos.
- A parcela é projeção sempre que uma das referências for projetada.

## 27. Monofasia com parâmetros do item

**Contexto.** As expressões oficiais da monofasia (tratamentos 23 a 28) usam alíquota ad rem principal e secundária, percentual de biocombustível, variação da mistura e percentual de diferimento, que a oficial fixa como constantes no código. A CBS ad rem foi fixada pela Portaria MF 3.074/2026; o IBS de 2027 e 2028 incide sobre o valor da operação; o IBS ad rem de 2029 em diante não está fixado. Nem os dados oficiais nem o decreto regulamentador trazem a correspondência entre NCM ou código ANP e o combustível.

**Opções consideradas.**
- Deduzir o combustível pelo NCM.
- Identificar o combustível num grupo próprio do item.

**Decisão.** O item informa o combustível no grupo `combustivel`, e a calculadora resolve, por tributo, as alíquotas e os percentuais que as expressões oficiais usam: a CBS da portaria ou a informada; o IBS sobre o valor da operação em 2027 e 2028; o IBS ad rem informado a partir de 2029. O percentual de biocombustível é exigido quando a expressão o usa, sem valor presumido. O IBS monofásico é calculado inteiro na posição do IBS estadual, porque é único no País.

**Consequências.**
- As expressões continuam sendo as dos dados oficiais.
- Sem alíquota cadastrada nem informada, o item é recusado com mensagem que indica o campo; a calculadora nunca assume zero.
- A dedução do IBS da CBS a recolher em 2027 e 2028 (art. 347, § 2º) fica com a apuração, fora do documento fiscal.

## 28. Erros de entrada como erros de entrada

**Contexto.** Em vários pontos a oficial responde erro interno (500) para entrada inválida do cliente: NCM ou NBS fora do formato nos dados abertos, ROC incompatível com o documento na geração de XML, falha de expressão e a mensagem defeituosa de CAL-012.

**Decisão.** Esses casos respondem o erro previsto no catálogo oficial para a situação: campo inválido (`REG-024`, 400), `CAL-008` ou `CAL-012`. Os códigos e títulos continuam os do catálogo oficial; nenhum código novo foi criado.

**Consequências.**
- Quem integra a calculadora distingue erro de entrada de falha técnica.
- O catálogo de erros continua o mesmo da oficial.
- Pelo mesmo critério, listas com elemento nulo (itens, trechos do pedágio, documentos da base de NFS-e), objeto do ROC sem `tribCalc` e extensão de trecho zero ou negativa respondem erro de entrada, em vez de falha técnica.

## 29. Alíquota fixa da locação sobre a receita bruta

**Contexto.** A classificação 221001 (locação, cessão onerosa ou arrendamento de bem imóvel com alíquota sobre a receita bruta) corresponde ao regime opcional do art. 487 da LC 214/2025: IBS e CBS de 3,65% da receita bruta recebida (§ 2º), distribuídos entre as parcelas do IBS e a CBS na proporção das alíquotas de referência (§ 12). A classificação tem nos dados oficiais de 2026 as alíquotas 3,285% de CBS, 0,365% de IBS estadual e 0% de IBS municipal, que somam 3,65%. O tratamento é "Alíquota fixa fictícia", sem ajuste, e a partir de 2027 a oficial exige as alíquotas na entrada. Sem regra própria, o preenchimento automático aplicaria a alíquota geral cheia.

**Decisão.** A 221001 entra nos regimes de alíquota fixa com total de 3,65%, distribuído pelas referências como os demais regimes. Como o tratamento oficial calcula pelas alíquotas nominais, a alíquota informada prevalece por componente, e a parcela do regime só preenche o componente não informado.

**Consequências.**
- Em 2026 o resultado coincide com o dos dados oficiais, e a regressão oficial permanece idêntica.
- A partir de 2027 o item é calculado sem alíquota informada, com a parcela do regime em `aliquotasAplicadas`.

## 30. Compra governamental com combustível

**Contexto.** A redução da compra governamental incide sobre a alíquota ad valorem. Na monofasia a CBS é ad rem, e as expressões dos tratamentos 23 e 25 não têm alíquota efetiva. A oficial não chega a esse ponto, porque não calcula a monofasia.

**Decisão.** Item com monofasia em operação com compra governamental é recusado com erro de validação que explica o motivo.

**Consequências.**
- Nenhum valor é produzido por uma regra que a lei não define.
- Quando houver regra publicada, o caso poderá ser implementado sem mudar o contrato.
