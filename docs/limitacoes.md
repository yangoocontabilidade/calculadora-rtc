# Limitações e pontos não confirmados

## Fora do escopo atual

- **Validação de XML contra XSD.** O motor gera o grupo de tributação em XML, mas não o valida contra os esquemas oficiais.
- **Consultas de NFS-e** sobre indicador de operação, local de operação e locais de fornecimento e incidência.
- **Download e verificação de versão** da aplicação offline oficial.
- **Versões da calculadora oficial posteriores à 1.6.1.**

## Não implementado no próprio original

A calculadora oficial 1.6.1 responde com erro de falta de implementação ou devolve grupos vazios em vários pontos, e o motor faz o mesmo:

- tratamentos com ajuste (entre eles todos os de monofasia, o que torna a monofasia inalcançável com os dados atuais);
- transferência de crédito, ajuste de competência, estorno de crédito, crédito presumido e devolução de tributos (grupos sempre ausentes no cálculo);
- algumas classificações marcadas como em desenvolvimento.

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
- As deduções manuais aguardam revisão independente.
- A verificação de tipos com o compilador TypeScript sobre o JSDoc ainda não foi feita.
