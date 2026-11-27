# Divergências entre a documentação oficial e o código

A calculadora oficial documenta seu comportamento em vários lugares: `README.md`, registros de decisão de arquitetura em `docs/adr`, `docs/exemplos.md`, `CHANGELOG.md`, anotações OpenAPI dos controladores, Javadoc e comentários do código, e nomes e descrições dos testes. Em alguns pontos esses textos não correspondem ao que o código Java e os dados da versão 1.6.1 (commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`) fazem.

O motor segue sempre o código e os dados, porque o objetivo é dar os mesmos resultados da calculadora oficial em execução (ver [engenharia-reversa.md](engenharia-reversa.md)). Este documento lista as divergências conferidas no código, para que quem compara o motor com a documentação oficial saiba qual comportamento esperar. Pontos em que a documentação apenas omite um detalhe, sem afirmar algo diferente, não estão listados; os comportamentos notáveis do original estão em [achados.md](achados.md).

## Registros de decisão de arquitetura (`docs/adr`)

| Tema | O que a documentação oficial diz | O que o código faz | Efeito |
|---|---|---|---|
| Totais da observabilidade | O ADR010 afirma que apenas itens com estado `CALCULADO` participam da totalização. | `ObservabilidadeService` totaliza os itens `CALCULADO` e `CALCULO_SIMULADO`, sem distinção no resultado. O estado `CALCULO_SIMULADO` foi acrescentado na versão 1.5.0, e o ADR não foi atualizado. | O motor inclui os dois estados nos totais do modo de observabilidade. |
| Situação HTTP da validação de entrada | O ADR007 associa erros de validação de entrada à situação 422. | Violações das anotações de validação do corpo (`MethodArgumentNotValidException`) respondem 400. Só as exceções de domínio derivadas de `ValidacaoException` respondem 422. | O motor responde 400, com o título "Campos inválidos.", para violações de estrutura, e 422 para regras de negócio (ver [contrato.md](contrato.md)). |
| Situação HTTP de inconsistência estrutural | O ADR007 associa inconsistências estruturais à situação 500. | `EstruturaInconsistenteException` responde 400. | O motor usa 400. |
| Expressões de cálculo | O ADR001 cita três colunas de expressão no tratamento tributário (alíquota, base de cálculo e tributo calculado) e prevê validação das expressões na carga ou manutenção dos dados. | A entidade tem sete colunas de expressão (alíquota, alíquota efetiva, base de cálculo, tributo calculado, tributo devido, percentual de diferimento e valor de diferimento). Não há validação de expressões no código Java da aplicação. | O motor avalia as sete expressões, com a semântica do avaliador do código (ver [calculo.md](calculo.md)). |
| Arredondamento centralizado | O ADR003 declara que a política de arredondamento é centralizada e que ajustes locais de escala fora dela são evitados; o comentário do código afirma que o arredondamento final de apresentação ocorre só na serialização JSON. | `BaseCalculoUnificadaNfseService` arredonda `baseRG` e `baseSN` a 2 casas, *half even*, no próprio serviço, antes da serialização. | O motor arredonda a base unificada da NFS-e no mesmo ponto, e ela sai com escala 2 (ver [precisao.md](precisao.md)). |
| Plataforma e concorrência | O ADR005 cita o Spring Boot 3.5.13 e afirma que as threads virtuais são habilitadas por propriedade e usadas diretamente no processamento paralelo por item. | O `pom.xml` fixa o Spring Boot 3.5.16. Nenhuma propriedade de threads virtuais existe nos arquivos de configuração. Só a observabilidade usa threads virtuais; o modo normal usa `parallelStream`, e os tributos de cada item usam tarefas assíncronas no pool comum. | Sem efeito sobre valores. O motor calcula em sequência e fixa a ordem do erro relatado quando vários itens falham (ver [decisoes.md](decisoes.md)). |
| Cache | O ADR008 afirma que cada cache é especificado em configuração e que as métricas são registradas automaticamente por `CaffeineCacheMetrics`. | Há nomes de cache sem especificação na configuração, e `CaffeineCacheMetrics` não é referenciado: as métricas são registradas manualmente. | Sem efeito. O motor não tem cache: os dados ficam em memória, com leitura imutável. |

## Anotações OpenAPI

| Tema | O que a documentação oficial diz | O que o código faz | Efeito |
|---|---|---|---|
| Aviso de dados simulados no cálculo | A documentação do cabeçalho `x-warning-dados-simulados` descreve os valores 1 a 6, entre eles dois ligados ao redutor de compras governamentais e um (6) para alíquotas informadas pelo usuário com redutor não definido. | No cálculo da operação, qualquer fato gerador a partir de 2027 devolve 6, com ou sem alíquotas informadas; em 2026, só CST 010, 220 ou 221 produzem 5. Os ramos de 1 a 4 são inalcançáveis, e a detecção de compra governamental não está implementada. | O motor devolve só 5 ou 6 no cálculo da operação, com as mesmas condições. |
| Situação HTTP das bases de cálculo | O OpenAPI dos endpoints de base de cálculo anuncia 422 para erro de validação. | Os serviços de base de cálculo de mercadorias e de NFS-e simples lançam `CampoInvalidoException`, que responde 400. | O motor usa 400 nesses casos. |
| NCM e NBS inválidos nos dados abertos | O OpenAPI anuncia 400 para parâmetros inválidos. | Nas consultas de aplicabilidade de NCM e NBS, código com caracteres não numéricos ou com tamanho diferente do exigido lança `jakarta.validation.ValidationException`, que não tem tratador próprio e responde 500, "Erro de sistema não previsto". | O motor responde 500, com a mensagem da validação. |
| Documentos de XML | O exemplo de resposta de `GET /xml/generate` mostra as versões de nota técnica `v1.30` (NF-e e NFC-e) e `v1.10` (demais documentos) e não lista BP-e TM nem NFS-e. | `TipoDocumento` devolve `v1.36` para NF-e e NFC-e e `v1.14a` para os demais, com 7 documentos na listagem de geração e 8 na de validação. | `listarDocumentosDeGeracao` e `listarDocumentosDeValidacao` seguem o código. |

## `CHANGELOG.md`

| Tema | O que a documentação oficial diz | O que o código faz | Efeito |
|---|---|---|---|
| Tributação regular com alíquota de IBS informada | A entrada da versão 1.5.0 afirma que, quando há alíquota de IBS (estadual ou municipal) informada, o grupo de tributação regular não é aplicado ao item. | Nenhuma condição do código implementa isso: a alíquota de IBS informada só habilita o cálculo do IBS. O teste oficial `Teste_000001_4` espera tributação regular de IBS em 2027 com alíquotas nominais informadas. | O motor aplica a tributação regular também com alíquota de IBS informada. |
| Devolução de tributos | A entrada da versão 1.5.0 registra o campo `pDevTrib` em `DevolucaoTributosDomain`. | O método que monta a devolução de tributos devolve nulo (marcado como a implementar), então o grupo nunca é preenchido no cálculo. | O motor não produz o grupo de devolução de tributos (ver [limitacoes.md](limitacoes.md)). |
| Histórico de versões e de migrações | A última entrada é a versão 1.6.0; a versão 1.3.0 cita os scripts `run-offline.bat` e `run-offline.ps1`; as migrações citadas vão até `V0048` e `V0058`. | O `pom.xml` e o `README.md` indicam a versão 1.6.1. Os scripts citados não existem no repositório. As migrações `V0049` a `V0057` e `V0059` não são mencionadas, entre elas as que tratam do Simples Nacional e a `V0053`, que deixa o redutor de compra governamental em 0.0 sem fim de vigência. | Os dados do motor vêm dos scripts SQL, não do histórico. Cada arquivo de dados registra as migrações que alteram a tabela (ver [dados.md](dados.md)). |

## Javadoc e comentários do código

| Tema | O que a documentação oficial diz | O que o código faz | Efeito |
|---|---|---|---|
| Serializadores de decimais | O Javadoc dos três serializadores de moeda, alíquota e quantidade afirma que `DecimalFormat` não é seguro para uso concorrente e que os métodos de formatação são sincronizados. | Os métodos de formatação de `ArredondamentoUtils` não são sincronizados e não usam `DecimalFormat`. | Sem efeito sobre o texto produzido. O motor formata com funções puras (ver [precisao.md](precisao.md)). |
| Itens do BP-e TM | O comentário de `BpeTMXmlService` diz que todos os objetos do ROC são alocados. | O serviço exige exatamente um objeto e usa o primeiro. | O motor gera o BP-e TM com exatamente um objeto e responde "ROC deve conter um item" nos demais casos. |
| Exceção de tributação regular informada indevidamente | A linha comentada em `ProcessamentoItemService` cita a exceção `DesoneracaoInformadaIndevidamenteException`. | Essa classe não existe, e nada é lançado nesse ponto. | Sem efeito: o motor também não lança erro nesse ponto. |
| Campo do ponteiro de erro | O registro `CodigoErro` descreve o campo padrão do erro como podendo ser sobrescrito por um campo específico do erro. | `ItemCollector.addErro` sempre usa o campo padrão. | O motor monta o ponteiro sempre com o campo padrão. |

## Testes oficiais

| Tema | O que a documentação oficial diz | O que o código faz | Efeito |
|---|---|---|---|
| Modo de arredondamento da alíquota do pedágio | O Javadoc de `Teste_PedagioService_BuscarAliquotaPadrao` e o nome do método `teste_BuscarAliquotaPadrao_ArredondamentoHalfUp` declaram arredondamento *half up* a 8 casas. | O código usa *half even*. O valor testado não tem empate na casa descartada, então os dois modos dão o mesmo resultado e o teste não distingue um do outro. | O motor usa *half even*. Os casos de empate estão cobertos por dedução manual (ver [verificacao.md](verificacao.md)). |
| Aviso de dados simulados | Os testes `deveRetornarCasoImpostoSeletivo` e `deveRetornarCasoGeral` têm nomes que indicam os casos de Imposto Seletivo e geral. | As asserções esperam `CASO_CALCULOS_SIMULADOS` (6), que é o que o código devolve para essas datas. | O motor segue as asserções e o código. |
| Outros nomes de testes | `Teste_validacao_11_NomenclaturaException` sugere um erro de nomenclatura; `deveLancarExcecaoQuandoErroGlobal5xx` sugere erro 5xx; `deveTransferirParaMunicipioQuandoDistritoFederalCompraAPartirDe2027` (`TributacaoCompraGovernamentalDomainTest`) indica transferência para município; `ano2026_PisCofinsDeduzidos` (`Teste_BaseCalculoService_CalcularISMercadorias`) indica o ano de 2026 com PIS e COFINS. | O primeiro espera resposta 2xx; o segundo usa o arquivo `entrada_com_erro_422.json`; o do Distrito Federal usa os cenários de estado, com o valor transferido para a UF, já que o código trata o Distrito Federal como estado; o último usa 2027 e não testa PIS nem COFINS. | O motor é conferido pelas asserções e pelos arquivos usados, não pelos nomes dos testes. |

## Exemplos da documentação

| Tema | O que a documentação oficial diz | O que o código faz | Efeito |
|---|---|---|---|
| Ordem dos avisos da base unificada | O exemplo de `docs/exemplos.md` mostra os avisos em ordem fixa, com `vPIS` antes de `vCOFINS`. | Os componentes são percorridos por um conjunto criado com `Set.of`, cuja ordem de iteração não é especificada e pode variar entre execuções. | O motor usa a ordem de declaração dos componentes, que reproduz o exemplo (ver [limitacoes.md](limitacoes.md)). |
