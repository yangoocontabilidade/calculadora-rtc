# Roadmap

Etapas do projeto, em ordem, seguidas dos próximos passos. Itens marcados com `[x]` estão concluídos e com `[ ]`, pendentes; as ressalvas de cada etapa aparecem como itens pendentes dela. Os próximos passos são intenções, sem prazo nem compromisso de entrega.

## Etapa 1: auditoria e reimplementação fiel

- [x] Auditoria completa da calculadora oficial 1.6.1 (commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`): código Java, scripts SQL, testes e documentação, lidos sem executar a calculadora. Publicada em [auditoria-rtc-regime-regular](https://github.com/yangoocontabilidade/auditoria-rtc-regime-regular).
- [x] Reimplementação fiel em JavaScript, o [motor-rtc](https://github.com/yangoocontabilidade/motor-rtc-js), conferida com a regressão oficial de 262 itens, os valores esperados dos testes Java, os testes de controlador e os exemplos de XML.
- [ ] Revisão independente das deduções manuais.
- [ ] Confirmar a equivalência dos dados com um banco gerado pelo processo oficial.

## Etapa 2: correções da calculadora oficial

- [x] Diferimento deduzido uma única vez.
- [x] Base de CBS e IBS derivada dos componentes também com Imposto Seletivo.
- [x] Compra governamental e tributação regular consolidadas com os tributos calculados; transferência da CBS consultada só com compra governamental.
- [x] Base negativa recusada com erro de validação.
- [x] Validações aplicadas a todo item: vínculo entre CST e cClassTrib, quantidade maior que zero e número de item único.
- [x] `CAL-012` e `CAL-008` como erros de negócio; entradas inválidas de dados abertos e XML como erro de entrada (400).
- [x] Data de atualização das consultas de Imposto Seletivo lida da coluna correta.
- [x] Aviso de dados simulados conforme os casos documentados.
- [x] Data e hora com fração de segundo e ponteiro de erro como JSON Pointer.

## Etapa 3: alíquotas embutidas

- [x] Alíquotas de CBS e IBS de 2026 a 2033, oficiais e projetadas, com situação, fundamentação e fonte; alíquotas informadas prevalecendo por componente.
- [x] Projeção da CBS pelo Acórdão TCU 2933/2026 e do IBS pela Resolução CGIBS 14/2026, dividido entre Estados e Municípios pela participação do ICMS e do ISS.
- [x] Registro de alíquotas próprias de Estados e Municípios a partir de 2029.
- [x] Pedágio calculado a partir de 2027.
- [x] Dados curados da base dados-reforma-tributaria em `dados/reforma`.

## Etapa 4: cálculos que a oficial não faz

- [x] Imposto Seletivo pelo NCM, conforme a MP 1.399/2026, a partir de 2027-02-02.
- [x] Regimes de alíquota fixa da incorporação imobiliária e do parcelamento do solo.
- [x] Monofasia dos combustíveis, com as alíquotas ad rem da CBS da Portaria MF 3.074/2026 e o IBS sobre o valor da operação em 2027 e 2028.
- [ ] Alíquotas ad rem do IBS sobre combustíveis a partir de 2029, quando forem publicadas.
- [ ] Identificação do combustível pelo código de produto da ANP, se houver correspondência oficial.
- [ ] Valor da variação da mistura de etanol anidro (620004 e 620005) no grupo próprio das notas técnicas posteriores à versão 1.6.1.

## Etapa 5: documentação e publicação

- [x] Documentação técnica, aviso legal e arquivos de governança.
- [x] Publicação no npm ([calculadora-rtc](https://www.npmjs.com/package/calculadora-rtc)).

## Próximos passos

### Alíquotas

- [ ] Substituir projeções por alíquotas oficiais quando forem fixadas (CBS de 2027 em diante, IBS de 2029 em diante).
- [ ] Registrar leis de Estados e Municípios que fixem alíquota própria.
- [ ] Acompanhar a conversão da MP 1.399/2026 e as alíquotas do Imposto Seletivo que dependem de dados fora do NCM.

### Funcionalidades ainda não cobertas

- [ ] Classificações sem cálculo definido: 620007 e as séries 800, 810, 811 e 830001.
- [ ] Créditos presumidos, ajuste de competência, estorno de crédito e Zona Franca de Manaus.
- [ ] Consultas de NFS-e: indicador de operação, local de operação e locais de fornecimento e incidência.
- [ ] Validação de XML contra os XSD oficiais, em módulo separado.

### Novas versões da calculadora oficial

- [ ] Avaliar as versões publicadas após a 1.6.1: comparar código, scripts SQL e testes e incorporar as mudanças de regra e de dados.

### Qualidade e distribuição

- [ ] Integração contínua com a suíte de testes, inclusive os testes que dependem do repositório oficial.
- [x] Declarações de tipos para TypeScript geradas a partir do JSDoc.
- [ ] Verificação de tipos com o compilador TypeScript sobre o JSDoc (`checkJs`) e tipos mais precisos para os objetos de resultado.
- [ ] Empacotamento dos dados para uso no navegador, com carga sob demanda.
- [ ] Comparação com resultados oficiais de cenários novos.
