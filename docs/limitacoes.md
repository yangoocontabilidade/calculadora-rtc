# Limitações e pontos não confirmados

## Alíquotas

- **Projeções.** A CBS de 2027 em diante e o IBS de 2029 em diante são projeções (ver [aliquotas.md](aliquotas.md)). As alíquotas efetivas dependem de atos ainda não publicados e podem diferir.
- **Data de corte.** As alíquotas refletem as fontes consultadas até 26/11/2026 (gerais) e 27/11/2026 (combustíveis), sem compromisso de atualização.
- **Alíquotas próprias de Estados e Municípios.** Nenhuma lei de ente está registrada; a partir de 2029, a calculadora usa a referência da esfera.
- **IBS sobre combustíveis a partir de 2029.** Não há alíquota ad rem fixada nem estimada oficialmente; ela deve ser informada.
- **Combustível pelo NCM ou pelo código ANP.** Não há correspondência oficial; o combustível é informado no item.
- **Imposto Seletivo.** NCM cuja alíquota depende de teor alcoólico, destaque Ex ou características do veículo exige a alíquota informada. A alíquota ad rem dos cigarros não é aplicada automaticamente. A extração de bens minerais com incidência registrada nos dados oficiais (minério de ferro, petróleo e gás natural, NCM 2601, 2709 e 2711) também não tem alíquota automática e exige a alíquota informada.
- **Unidade do combustível.** A quantidade do item com monofasia deve estar na unidade cadastrada do combustível (`L` ou `KG`); outra unidade é recusada. A conversão do volume a 20 °C cabe a quem informa a quantidade.
- **Variação da mistura de etanol anidro (620004 e 620005).** A fórmula oficial calcula o tributo sobre a diferença entre a mistura e o percentual obrigatório (`variacaoPontoPercentual`), mas o leiaute da versão 1.6.1 só leva esse valor ao grupo `gMonoPadrao`, que essas classificações não têm nos dados oficiais. O resultado traz o grupo `gMonoRet`, sem o valor da variação. Notas técnicas posteriores da NF-e tratam a diferença em grupo próprio (recolhimento adicional em 620004 e ressarcimento em 620005), ainda não incorporado.
- **Combustível em 2026.** Antes de 2027-01-08 não há alíquota ad rem da CBS cadastrada, e em 2026 não há alíquota ad rem do IBS; os itens com monofasia exigem as duas informadas.

## Sem cálculo definido

Continuam respondendo erro de falta de implementação (`CAL-007`), como na calculadora oficial:

- a classificação 620007 (perecimento, deterioração, roubo, furto ou extravio no regime monofásico);
- as séries 800, 810 e 811 e a classificação 830001 (transferências, ajustes e estornos).

Não são produzidos pelo cálculo, como na oficial, os grupos de transferência de crédito, ajuste de competência, estorno de crédito, crédito presumido e devolução de tributos.

Não respondem erro, mas usam as alíquotas gerais por falta de regime específico na calculadora:

- os serviços financeiros e as operações do FGTS (010001 e 010002), cujo regime específico (LC 214/2025, arts. 181 e seguintes) não está implementado;
- as operações da Zona Franca de Manaus e das áreas de livre comércio, sem os créditos presumidos próprios.

Nesses casos, as alíquotas do regime podem ser informadas em `aliquotasNominais`.

A compra governamental com combustível de tributação monofásica é recusada, porque a redução da compra governamental se aplica a alíquota ad valorem e não há regra de cálculo para a alíquota ad rem.

## Fora do escopo atual

- **Validação de XML contra XSD.** A calculadora gera o grupo de tributação em XML, mas não o valida contra os esquemas oficiais.
- **Consultas de NFS-e** sobre indicador de operação, local de operação e locais de fornecimento e incidência.
- **Download e verificação de versão** da aplicação offline oficial.
- **Versões da calculadora oficial posteriores à 1.6.1.** As tabelas fiscais são as da versão 1.6.1.
- **Dedução do IBS da CBS a recolher** em 2027 e 2028 (LC 214/2025, art. 347, § 2º), que pertence à apuração.

## Inferido, não confirmado por execução

| Ponto | Comportamento adotado |
|---|---|
| Mensagens padrão das violações de estrutura | Textos do provedor de validação em português do Brasil; tabela substituível |
| Detalhe da resposta de corpo ilegível | Só a mensagem principal, sem o prefixo e a posição gerados pela biblioteca de leitura |
| Campo `instance` no erro de parâmetro ausente | Não incluído |
| Recuo do XML formatado | 2 espaços, como os exemplos oficiais |
| Conversão de competência de apuração, indicador de doação e créditos presumidos no XML | Texto do ROC, sem exemplo oficial para comparar |
| Data da versão da base de dados | Parte da data do texto gravado com hora |
| Equivalência dos dados com um banco gerado pelo Flyway | Modo de transação `hibrido` do gerador |
| Aceitação da situação da NFS-e pela posição na enumeração | Aceita, como o leitor de JSON do original faz por padrão |

## Ordem fixada onde o original é indeterminado

- Erro relatado no modo normal com vários itens inválidos: o do primeiro item na ordem de entrada.
- Ordem das violações de estrutura: a de declaração dos campos e das regras.
- Ordem dos avisos da base unificada: a de declaração dos componentes.
- Falha em mais de um trecho do pedágio: a do primeiro trecho.
- Empates de ordenação nas consultas de dados abertos: a ordem das tabelas.

## Verificação

- Classificações sem valor esperado próprio nos testes oficiais são verificadas só pelas regras gerais.
- As correções e as implementações novas não têm gabarito oficial; são verificadas por testes com valores deduzidos da legislação e das alíquotas publicadas.
- As deduções manuais aguardam revisão independente.
- As declarações de tipos são geradas a partir do JSDoc, sem a verificação completa do código pelo compilador (`checkJs`); parte dos objetos de resultado aparece com tipos genéricos.
