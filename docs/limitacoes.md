# Limitações e pontos não confirmados

## Alíquotas

- **Projeções.** A CBS de 2027 em diante e o IBS de 2029 em diante são projeções (ver [aliquotas.md](aliquotas.md)). As alíquotas efetivas dependem de atos ainda não publicados e podem diferir.
- **Data de corte.** As alíquotas refletem as fontes consultadas até 26/11/2026 (gerais) e 27/11/2026 (combustíveis), sem compromisso de atualização.
- **Alíquotas próprias de Estados e Municípios.** Nenhuma lei de ente está registrada; a partir de 2029, a calculadora usa a referência da esfera.
- **IBS sobre combustíveis a partir de 2029.** Não há alíquota ad rem fixada nem estimada oficialmente; ela deve ser informada.
- **Combustível pelo NCM ou pelo código ANP.** Não há correspondência oficial; o combustível é informado no item.
- **Imposto Seletivo.** NCM cuja alíquota depende de teor alcoólico, destaque Ex ou características do veículo exige a alíquota informada. A alíquota ad rem dos cigarros não é aplicada automaticamente.

## Sem cálculo definido

Continuam respondendo erro de falta de implementação (`CAL-007`), como na calculadora oficial:

- a classificação 620007 (perecimento, deterioração, roubo, furto ou extravio no regime monofásico);
- as séries 800, 810 e 811 e a classificação 830001 (transferências, ajustes e estornos);
- os grupos de transferência de crédito, ajuste de competência, estorno de crédito, crédito presumido e devolução de tributos, sempre ausentes no cálculo.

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
- A verificação de tipos com o compilador TypeScript sobre o JSDoc ainda não foi feita.
