# Aviso de procedência dos dados

Os arquivos desta pasta derivam do banco de dados da calculadora oficial do regime regular da Receita Federal do Brasil, reconstruído pela aplicação dos scripts SQL do repositório oficial.

- Repositório oficial: https://github.com/ReceitaFederal/calculadora-rtc-regime-regular
- Versão: 1.6.1
- Commit: 150cccbe414d4a5edea703e4f7a424af5aa222c7
- Licença do projeto oficial: MIT
- Processo de geração: `ferramentas/gerar-dados.js` (não faz parte do pacote publicado)

Os dados foram reorganizados em arquivos JSON por tabela. Os valores decimais são gravados como texto e as datas como texto ISO. Os scripts de origem não foram alterados.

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
