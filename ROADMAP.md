# Roadmap

Etapas do projeto, em ordem, seguidas dos próximos passos. Itens marcados com `[x]` estão concluídos e com `[ ]`, pendentes; as ressalvas de cada etapa aparecem como itens pendentes dela. Os próximos passos são intenções, sem prazo nem compromisso de entrega.

## Etapa 0: auditoria da calculadora oficial

- [x] Inventário completo do repositório oficial na versão 1.6.1 (commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`): código Java, scripts SQL, XSD, testes e documentação.
- [x] Leitura do núcleo de cálculo: preparação do item, cálculo de CBS, IBS e IS, compras governamentais, totais e serialização.
- [x] Levantamento das regras de arredondamento e precisão (escala 8, *half even*, 34 dígitos nas divisões, formatação de saída).
- [x] Catálogo das expressões de cálculo gravadas nos dados (21 textos distintos) e dos tratamentos tributários.
- [x] Levantamento das consultas SQL e das regras de vigência.
- [x] Catálogo dos erros, códigos e mensagens da API.
- [x] Documentação completa da auditoria (fórmulas, regras, achados e rastreabilidade até o código Java), que serviu de especificação para o motor.
- [x] Publicação da auditoria em repositório próprio: [auditoria-rtc-regime-regular](https://github.com/yangoocontabilidade/auditoria-rtc-regime-regular).

## Etapa 1: preparação e corpus de verificação

- [x] Estrutura do pacote: módulos ECMAScript, Node.js 22+, executor de testes nativo, tipagem por JSDoc.
- [x] Corpus de verificação: 851 valores esperados extraídos dos testes Java oficiais, índice de 121 recursos de teste com hash SHA-256 e 14 deduções manuais de casos-limite.
- [ ] Revisão independente das deduções manuais por uma segunda pessoa.

## Etapa 2: módulo numérico

- [x] Tipo `Decimal` (inteiro com escala): operações exatas, arredondamento *half even*, divisão com 34 dígitos significativos, comparação e forma textual igual à do `BigDecimal`.
- [x] Política de precisão interna e formatação de moeda, alíquota e quantidade, com rejeição de negativos.

## Etapa 3: dados fiscais e consultas

- [x] Gerador que aplica os scripts SQL oficiais na ordem do Flyway e grava cada tabela em JSON (54 tabelas), com manifesto de hashes e aviso de procedência.
- [x] Módulo de consulta com as regras de vigência e seleção das consultas do original e as exceções de domínio com as mensagens exatas.
- [ ] Confirmar a equivalência dos dados com um banco gerado pelo processo oficial (o modo de transação dos scripts não pôde ser observado).

## Etapa 4: avaliador de expressões

- [x] Analisador e avaliador próprios (números, variáveis, `+ - * /`, parênteses), sem `eval`, com a semântica de precisão do original.
- [x] Os 21 textos reais dos dados conferidos.

## Etapa 5: cálculo de um tributo

- [x] CBS, IBS estadual, IBS municipal e Imposto Seletivo: tipos de alíquota, redução, alíquota efetiva, base, tributo calculado e devido, diferimento.
- [x] 178 valores esperados conferidos.

## Etapa 6: item, operação, observabilidade e memória de cálculo

- [x] Preparação do item, compra governamental, tributação regular, monofasia (estrutura), totais.
- [x] Modo normal (primeiro erro interrompe) e modo de observabilidade (um erro por item).
- [x] Memória de cálculo em texto igual à do original.
- [x] Regressão oficial de 262 itens: 5.056 campos idênticos; 738 textos de memória idênticos.
- [x] 549 valores esperados aplicáveis do corpus conferidos.

## Etapa 7: contrato de entrada e saída

- [x] Serialização JSON campo a campo, com a ordem de campos e a formatação de cada classe do original; texto idêntico ao gabarito de 262 itens.
- [x] Leitura de JSON com decimais exatos, inclusive em ambientes sem acesso ao texto de origem dos números.
- [x] Formato de data e hora da entrada, validação de estrutura (equivalente às anotações de validação) e respostas de erro 400.
- [ ] Confirmar os textos padrão das mensagens de validação, que no original vêm do provedor de validação e do idioma da JVM.

## Etapa 8: bases de cálculo e pedágio

- [x] Base unificada de NF-e e NFC-e, bases de mercadorias (IS e CBS/IBS), base simples de NFS-e e base unificada de NFS-e (Simples Nacional, MEI, salão parceiro, locação).
- [x] Pedágio com rateio por trecho e totais.
- [x] Os testes de controlador oficiais dessas funcionalidades executados no motor: 50 métodos, 66 + 58 valores esperados conferidos.

## Etapa 9: consultas de dados abertos

- [x] As 33 consultas do original, com a mesma conversão de parâmetros e os mesmos erros.
- [x] Os testes de controlador oficiais executados no motor: 156 casos e 347 expectativas; 80 valores esperados conferidos.

## Etapa 10: geração de XML

- [x] Grupo de tributação de NF-e, NFC-e, CT-e, CT-e Simplificado, BP-e, BP-e TM e NF3-e; XML idêntico aos exemplos oficiais.
- [ ] Confirmar o recuo da saída formatada do original (os exemplos usam 2 espaços).
- [ ] Confirmar as conversões sem exemplo oficial (competência de apuração, indicador de doação, créditos presumidos).

## Próximos passos

### Validação de XML contra XSD

- [ ] Módulo separado, voltado ao servidor, para validar o grupo e a nota contra os XSD oficiais (exige um validador XSD 1.0 completo).

### Uso sem rede e atualização de dados

- [ ] Empacotamento dos dados para uso no navegador (carga sob demanda por tabela).
- [ ] Processo de atualização dos dados com verificação de hash e de compatibilidade entre versão do motor e versão dos dados.
- [ ] Medição de tamanho e desempenho.

### Novas versões da calculadora oficial

- [ ] Acompanhar as versões publicadas após a 1.6.1 (por exemplo, a 1.7.2): comparar código, scripts SQL e testes, atualizar regras e dados e registrar as diferenças no CHANGELOG.

### Funcionalidades ainda não cobertas

- [ ] Consultas de NFS-e: indicador de operação, local de operação e locais de fornecimento e incidência.
- [ ] Funcionalidades que a calculadora oficial 1.6.1 ainda não implementa (monofasia alcançável, créditos presumidos, ajuste de competência, Zona Franca de Manaus, entre outras), à medida que o original as implementar.

### Qualidade e distribuição

- [ ] Integração contínua com a suíte de testes, inclusive os testes que dependem do repositório oficial.
- [ ] Verificação de tipos com o compilador TypeScript sobre o JSDoc.
- [ ] Publicação no npm.
- [ ] Comparação com resultados oficiais de cenários novos, que não serviram de base ao desenvolvimento.
