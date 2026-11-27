# Aviso legal

## Natureza do projeto

A calculadora-rtc é um projeto independente, de código aberto, mantido pela Yangoo Contabilidade Digital. **Não é uma ferramenta oficial** e não tem vínculo com a Receita Federal do Brasil, com o Comitê Gestor do IBS, com o SERPRO ou com qualquer outro órgão público.

A calculadora foi construída a partir da calculadora oficial do regime regular da Reforma Tributária do Consumo, versão 1.6.1 (commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`), mas não reproduz o seu comportamento em todos os pontos: corrige defeitos, implementa cálculos que a oficial não faz e embute alíquotas que a oficial não traz. Os resultados não têm valor oficial e não substituem a legislação, os atos normativos publicados nem as ferramentas oficiais.

## Alíquotas embutidas

A calculadora traz alíquotas de CBS, IBS e Imposto Seletivo e alíquotas ad rem de combustíveis, cada uma com uma situação:

- **`OFICIAL`**: alíquota fixada em lei ou em ato normativo publicado, na leitura feita até a data de corte.
- **`PROJECAO`**: estimativa obtida pela metodologia descrita em [docs/aliquotas.md](docs/aliquotas.md), a partir de cálculos do TCU e do Comitê Gestor do IBS. **Não é alíquota vigente** e pode diferir, inclusive de forma relevante, da alíquota que vier a ser fixada.
- **`MP_EFEITOS_FUTUROS`**: alíquota prevista em medida provisória ainda não convertida em lei, que pode ser alterada ou perder a eficácia.
- **`INFORMADA`** e **`LEI_DO_ENTE`**: alíquota informada por quem usa a calculadora ou registrada a partir de lei de Estado ou Município; a exatidão é de quem a informa ou registra.

As alíquotas refletem as fontes consultadas até a data de corte indicada nos arquivos de dados. A interpretação das normas feita para montá-las pode não coincidir com a de outros intérpretes ou da administração tributária.

## Atualizações

A legislação da Reforma Tributária, as alíquotas, as classificações tributárias e as tabelas de apoio mudam com frequência. Os mantenedores **não se obrigam a atualizar as alíquotas embutidas**, a substituir projeções por alíquotas oficiais quando elas forem publicadas, a acompanhar novas versões da calculadora oficial nem a publicar atualizações em prazo algum.

Os dados distribuídos com a calculadora podem estar desatualizados em relação à legislação vigente na data do uso.

## Divergências e erros

A calculadora foi verificada pelos testes descritos em [docs/verificacao.md](docs/verificacao.md), mas nenhum conjunto de testes cobre todas as combinações de entrada. Podem existir erros de cálculo, de dados, de alíquotas, de interpretação da legislação ou de geração de documentos que não foram identificados.

As correções em relação à calculadora oficial estão descritas em [docs/achados.md](docs/achados.md). Por causa delas, os resultados podem diferir dos da calculadora oficial nos pontos ali indicados.

## Responsabilidade de quem usa

Quem usa a calculadora, diretamente ou incorporada a outro sistema, é responsável por:

- conferir os resultados antes de utilizá-los em documentos fiscais, declarações, apuração de tributos, precificação ou qualquer decisão;
- verificar a situação de cada alíquota aplicada, informada no resultado, e se ela corresponde à legislação aplicável na data da operação;
- informar as alíquotas corretas quando as embutidas não forem as aplicáveis;
- consultar a legislação, os canais oficiais e, quando necessário, um profissional habilitado.

O uso da calculadora não estabelece relação de prestação de serviços, consultoria ou assessoria com a Yangoo Contabilidade Digital ou com os demais contribuidores.

## Ausência de garantia e limitação de responsabilidade

A calculadora é fornecida **"no estado em que se encontra"**, sem garantia de qualquer espécie, expressa ou implícita, inclusive de exatidão, atualização, adequação a uma finalidade específica ou ausência de erros, nos termos da [licença MIT](LICENSE).

Na máxima extensão permitida pela legislação aplicável, os mantenedores e contribuidores não respondem por danos, prejuízos, multas, juros, autuações ou quaisquer outras consequências decorrentes do uso da calculadora, de seus resultados, das alíquotas embutidas, da falta de atualização ou de erros, seja em ação contratual, extracontratual ou de outra natureza.

## Relato de problemas

Alíquotas incorretas ou desatualizadas e erros encontrados podem ser relatados nas [issues do repositório](https://github.com/yangoocontabilidade/calculadora-rtc/issues). Para alíquotas, indique a fonte primária (lei, ato normativo ou publicação oficial). O relato ajuda a melhorar o projeto, mas não gera obrigação de correção nem prazo de resposta.
