# Aviso de procedência dos dados

Os arquivos desta pasta derivam do banco de dados da calculadora oficial do regime regular da Receita Federal do Brasil, reconstruído pela aplicação dos scripts SQL do repositório oficial.

- Repositório oficial: https://github.com/ReceitaFederal/calculadora-rtc-regime-regular
- Versão: 1.6.1
- Commit: 150cccbe414d4a5edea703e4f7a424af5aa222c7
- Licença do projeto oficial: MIT
- Processo de geração: `ferramentas/gerar-dados.js` (incluído no repositório; não é usado pelo cálculo)

Os dados foram reorganizados em arquivos JSON por tabela. Os valores decimais são gravados como texto e as datas como texto ISO. Os scripts de origem não foram alterados.

Essas tabelas são as listadas em `MANIFESTO.json`, que registra o SHA-256 e a contagem de linhas de cada uma.

## Arquivos que não derivam do repositório oficial

| Arquivo | Conteúdo | Fontes |
|---|---|---|
| `aliquotas-gerais.json` | Alíquotas de CBS, IBS estadual e IBS municipal por ano, oficiais e projetadas, com a metodologia | LC 214/2025; Acórdão TCU 2933/2026; Resolução CGIBS 14/2026 |
| `aliquotas-proprias.json` | Alíquotas de IBS fixadas por lei de Estados e Municípios (vazio na data de corte) | Leis dos entes, quando registradas |
| `imposto-seletivo-automatico.json` | Alíquotas ad valorem do Imposto Seletivo por NCM | MP 1.399/2026, Anexos IV e V |
| `regimes-aliquota-fixa.json` | Montantes fixos da incorporação imobiliária e do parcelamento do solo | LC 214/2025, arts. 485 e 486 |
| `monofasia-combustiveis.json` | Alíquotas ad rem da CBS por combustível e regra do IBS em 2027 e 2028 | Portaria MF 3.074/2026; LC 214/2025, art. 344 |
| `reforma/` | Dados curados da Reforma Tributária do Consumo | Base dados-reforma-tributaria (https://github.com/yangoocontabilidade/dados-reforma-tributaria), da Yangoo Contabilidade Digital, sob licença MIT |

Esses arquivos são da calculadora-rtc, sob a licença MIT do projeto. Os endereços das fontes estão em cada arquivo. Os textos normativos citados são atos oficiais, não sujeitos a direitos autorais (Lei 9.610/1998, art. 8º, IV).

## Licença do projeto oficial

MIT License

Copyright (c) 2026 Receita Federal do Brasil

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
