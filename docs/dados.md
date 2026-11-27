# Dados fiscais

A pasta `dados/` contém as tabelas que a calculadora oficial consulta: alíquotas, classificações tributárias (cClassTrib), situações tributárias (CST), tratamentos tributários com as expressões de cálculo, NCM, NBS, aplicabilidade de NCM e NBS por classificação, UF, municípios, redutores, transferências de CBS, tipos de documento fiscal, grupos de DF-e e de atores, entre outras.

## Origem

O banco da calculadora oficial é gerado pelo Flyway a partir de um script base (`B0001`) e de migrações (`V0002` a `V0059`), com scripts executados antes e depois das migrações. O gerador `ferramentas/gerar-dados.js`:

1. aplica esses scripts, na ordem do Flyway, num SQLite temporário (com o SQLite embutido do Node.js);
2. lê o estado final de cada tabela;
3. grava um JSON por tabela, com a procedência no próprio arquivo;
4. grava `MANIFESTO.json` com o número de linhas e o SHA-256 de cada arquivo, e `execucao.json` com o resumo da aplicação dos scripts.

```bash
node ferramentas/gerar-dados.js --oficial=../calculadora-oficial
```

Os scripts oficiais não são alterados. Carimbos de data gerados no momento da execução (`datetime('now')`) são gravados como nulos, para que a geração seja reproduzível.

## Formato

```json
{
  "procedencia": {
    "repositorioOficial": "https://github.com/ReceitaFederal/calculadora-rtc-regime-regular",
    "versao": "1.6.1", "commit": "150cccbe...", "licenca": "MIT",
    "tabelaOrigem": "ALIQUOTA_REFERENCIA", "migracoesQueAlteram": ["B0001", "V0053"]
  },
  "colunas": [ { "nome": "ALRE_VALOR", "tipoDeclarado": "REAL", "decimal": true } ],
  "linhas": [ [1, "0.9", "2026-01-01", "2026-12-31", 2] ]
}
```

- Valores decimais são texto, na forma em que o original os lê (por exemplo `"60.0"` para uma coluna `REAL`).
- Datas são texto `yyyy-MM-dd`, como no banco oficial; a comparação de texto coincide com a cronológica.
- Ao carregar, os nomes de coluna viram nomes de campo (`CLTR_DATA_ATUALIZACAO` → `dataAtualizacao`, `TRST_TBTO_ID` → `tributoId`); indicadores `IN_*` e `IND_*` viram booleanos.

## Carga

```js
import { carregarDados, criarRepositorio, criarFonteEmMemoria } from 'motor-rtc/dados';
import { criarFonteArquivos } from 'motor-rtc/dados/arquivos'; // só no Node.js

const dados = criarRepositorio(await carregarDados(criarFonteArquivos('./dados')));
```

O carregador confere a estrutura de cada tabela (colunas esperadas) e, quando a fonte permite, o hash do manifesto. No navegador, monte uma fonte em memória com os JSON obtidos por `fetch`.

## Vigência

Toda consulta recebe a data de referência (`yyyy-MM-dd`) e aplica a vigência de cada linha como o SQL do original: início inclusivo, fim inclusivo ou aberto. Onde o original não testa a vigência de uma tabela numa consulta, o motor também não testa.

## Limitações conhecidas

- A equivalência com um banco gerado pelo processo oficial não foi comparada diretamente: o modo de transação em que o Flyway aplica os scripts afeta o efeito de alguns `PRAGMA`. O gerador oferece os modos `hibrido` (padrão), `transacional` e `automatico`, e todas as verificações do projeto passam com o padrão.
- As tabelas de NCM, NBS e municípios vêm do repositório oficial; a fonte primária delas não é declarada lá.

## Licença

Os dados derivam do repositório oficial, sob licença MIT. O aviso completo está em [`dados/NOTICE.md`](../dados/NOTICE.md).
