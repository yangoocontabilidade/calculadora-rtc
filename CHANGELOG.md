# Changelog

Todas as mudanças relevantes do projeto são registradas aqui. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto adota o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

Cada versão indica a data de corte das alíquotas embutidas e a versão da calculadora oficial em que se baseia.

## [Não publicado]

## [0.1.1] - 2026-11-27

Sem mudança de cálculo nem de alíquotas.

### Alterado

- README com os selos de versão e de downloads do npm e os links do pacote e do código-fonte.
- Exemplo de uso no navegador importando da entrada principal, com a cópia dos dados para os arquivos públicos do site.

## [0.1.0] - 2026-11-27

Primeira versão. Baseada no motor-rtc 0.1.0, que reproduz a calculadora oficial do regime regular na versão 1.6.1 (commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`). Data de corte das alíquotas: 26/11/2026 (gerais) e 27/11/2026 (combustíveis).

### Adicionado

- Alíquotas de CBS, IBS estadual e IBS municipal de 2026 a 2033, oficiais e projetadas, aplicadas a partir de 2027 quando a entrada não as informa. Projeção da CBS pelo Acórdão TCU 2933/2026 e do IBS pela Resolução CGIBS 14/2026.
- Lista `aliquotasAplicadas` no resultado de `calcularOperacao` e `calcularTributosDetalhado`, com situação, fundamentação e fonte de cada alíquota usada.
- Registro de alíquotas próprias de Estados e Municípios a partir de 2029 (`dados/aliquotas-proprias.json`).
- Imposto Seletivo pelo NCM, conforme os Anexos IV e V da MP 1.399/2026, a partir de 2027-02-02.
- Cálculo dos regimes de alíquota fixa da incorporação imobiliária (220001, 220002, 221002, 221003), do parcelamento do solo (220003, 221004) e da locação de imóvel sobre a receita bruta (221001), com a parcela de cada tributo em `aliquotasAplicadas`.
- Cálculo da monofasia dos combustíveis (620001 a 620006), com o grupo de entrada `combustivel`, as alíquotas ad rem da CBS da Portaria MF 3.074/2026 e o IBS sobre o valor da operação em 2027 e 2028.
- Pedágio calculado a partir de 2027, com as alíquotas aplicadas por trecho.
- Dados curados da base dados-reforma-tributaria em `dados/reforma`.
- Pacote npm com os dados incluídos, entrada principal (`calculadora-rtc`) com as funções mais usadas e versão sem acesso a disco para o navegador, e carga automática dos dados do próprio pacote no Node.js, na primeira chamada; `carregarDadosEmbutidos` carrega os mesmos dados conferindo o manifesto.
- Declarações de tipos para TypeScript (`types/`), geradas a partir do JSDoc, para a entrada principal e para cada módulo.

### Corrigido em relação à calculadora oficial

- Diferimento deduzido uma única vez do tributo devido.
- Base de CBS e IBS derivada dos componentes também com Imposto Seletivo.
- Compra governamental consolidada com os tributos calculados; tributação regular agregada sem perder parcelas; transferência da CBS consultada só com compra governamental.
- Base de cálculo negativa recusada com erro de validação, em vez de convertida em zero.
- Vínculo entre CST e cClassTrib e quantidade maior que zero conferidos em todo item; número de item repetido recusado.
- `CAL-012` responde 404 com mensagem montada; falha de expressão responde `CAL-008`.
- NCM e NBS fora do formato nos dados abertos e ROC incompatível com o documento na geração de XML respondem campo inválido (400).
- Data de atualização das consultas de Imposto Seletivo lida da coluna correta.
- Aviso de dados simulados conforme os casos documentados a partir de 2027.
- Data e hora com fração de segundo aceita; ponteiro de erro do item como JSON Pointer também para campos aninhados.
- Na monofasia: cálculo não mais descartado na situação monofásica, volume de biocombustível retido sem arredondamento antecipado e total do item sem valor negativo.
- Estado `CALCULO_SIMULADO` da observabilidade pelo mesmo critério do `calculoSimulado` do modo normal.
- Extensão de trecho de pedágio zero ou negativa, lista com elemento nulo e objeto do ROC sem `tribCalc` recusados como erro de entrada.
- Mensagem do `CAL-007` sem o anúncio de funcionalidade em versão futura.
