# Aviso legal

## Natureza do projeto

O motor-rtc é um projeto independente, de código aberto, mantido pela Yangoo Contabilidade Digital. **Não é uma ferramenta oficial** e não tem vínculo com a Receita Federal do Brasil, com o Comitê Gestor do IBS, com o SERPRO ou com qualquer outro órgão público.

O motor reproduz o comportamento da calculadora oficial do regime regular da Reforma Tributária do Consumo em uma versão específica (1.6.1, commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`). Os resultados que ele produz não têm valor oficial e não substituem a calculadora oficial, a legislação nem os atos normativos publicados.

## Atualizações

A legislação da Reforma Tributária, as alíquotas, as classificações tributárias e as tabelas de apoio (NCM, NBS, municípios, vigências) mudam com frequência, e a calculadora oficial recebe novas versões. Os mantenedores **não se obrigam a acompanhar essas mudanças**, a publicar atualizações em prazo algum nem a manter o motor equivalente a versões da calculadora oficial posteriores à indicada acima.

Os dados fiscais distribuídos com o motor refletem os arquivos da versão oficial de referência e podem estar desatualizados em relação à legislação vigente na data do uso.

## Divergências e erros

A equivalência com a calculadora oficial foi verificada pelos testes descritos em [docs/verificacao.md](docs/verificacao.md), mas nenhum conjunto de testes cobre todas as combinações de entrada. Podem existir divergências em relação à calculadora oficial e erros de cálculo, de dados ou de geração de documentos que não foram identificados.

O motor reproduz também os comportamentos da calculadora oficial que divergem da sua documentação ou da legislação (ver [docs/achados.md](docs/achados.md) e [docs/divergencias-da-documentacao-oficial.md](docs/divergencias-da-documentacao-oficial.md)). Reproduzir um comportamento não significa que ele esteja correto do ponto de vista legal.

## Responsabilidade de quem usa

Quem usa o motor, diretamente ou incorporado a outro sistema, é responsável por:

- conferir os resultados antes de utilizá-los em documentos fiscais, declarações, apuração de tributos, precificação ou qualquer decisão;
- verificar se a versão do motor e os dados que ele contém correspondem à legislação aplicável na data da operação;
- consultar a legislação, os canais oficiais e, quando necessário, um profissional habilitado.

O uso do motor não estabelece relação de prestação de serviços, consultoria ou assessoria com a Yangoo Contabilidade Digital ou com os demais contribuidores.

## Ausência de garantia e limitação de responsabilidade

O motor é fornecido **"no estado em que se encontra"**, sem garantia de qualquer espécie, expressa ou implícita, inclusive de exatidão, atualização, adequação a uma finalidade específica ou ausência de erros, nos termos da [licença MIT](LICENSE).

Na máxima extensão permitida pela legislação aplicável, os mantenedores e contribuidores não respondem por danos, prejuízos, multas, juros, autuações ou quaisquer outras consequências decorrentes do uso do motor, de seus resultados, da falta de atualização ou de divergências e erros, seja em ação contratual, extracontratual ou de outra natureza.

## Relato de problemas

Divergências em relação à calculadora oficial e erros encontrados podem ser relatados nas [issues do repositório](https://github.com/yangoocontabilidade/motor-rtc-js/issues). O relato ajuda a melhorar o projeto, mas não gera obrigação de correção nem prazo de resposta.
