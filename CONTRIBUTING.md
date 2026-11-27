# Como contribuir

Obrigado pelo interesse em contribuir com a calculadora-rtc. Este guia reúne os princípios do projeto e o que se espera de uma contribuição.

## Princípios do projeto

- **Fundamentação.** Toda regra de cálculo aponta a sua base: a legislação, um ato normativo publicado ou o código e os dados da calculadora oficial. "Parece mais correto" não basta.
- **Correções documentadas.** Quando a calculadora oficial tem um defeito, a correção vem com um teste que registra o comportamento oficial e o corrigido, e com a descrição em [docs/achados.md](docs/achados.md).
- **Alíquotas com fonte e situação.** Toda alíquota embutida cita a fonte primária e a situação (`OFICIAL`, `PROJECAO` ou `MP_EFEITOS_FUTUROS`). Projeção segue a metodologia de [docs/aliquotas.md](docs/aliquotas.md); valor sem fonte não entra.
- **Contrato da API.** O resultado mantém o formato da API oficial; informações novas vão ao lado dele.

## Ambiente

- Node.js 22.12 ou superior.
- Nenhuma dependência para instalar.
- Opcional, mas recomendado: um clone da calculadora oficial na revisão de referência, para rodar os testes de comparação.

```bash
git clone https://github.com/ReceitaFederal/calculadora-rtc-regime-regular ../calculadora-oficial
git -C ../calculadora-oficial checkout 150cccbe414d4a5edea703e4f7a424af5aa222c7
CALCULADORA_OFICIAL=../calculadora-oficial npm test
```

Sem `CALCULADORA_OFICIAL`, os testes que leem arquivos do repositório oficial são pulados.

## Antes de abrir um pull request

1. Rode `npm test` com `CALCULADORA_OFICIAL` definida. Todos os testes devem passar, inclusive a regressão oficial de 262 itens.
2. Inclua testes para o comportamento novo ou corrigido, com o valor esperado deduzido da norma ou tirado de um teste ou arquivo oficial.
3. Atualize a documentação em `docs/` e o [CHANGELOG](CHANGELOG.md) na seção "Não publicado".
4. Descreva no pull request a fundamentação: dispositivo legal, ato normativo, ou arquivo e linhas do código oficial.

Para mudanças grandes, abra uma issue antes, para combinar a abordagem. Os mantenedores avaliam cada contribuição conforme o objetivo do projeto e a própria disponibilidade, e nem toda proposta é aceita.

## Regras de código

- JavaScript ES2022 em módulos ECMAScript, sem dependências e sem etapa de compilação.
- Nenhum valor de cálculo passa por `Number`: use `Decimal` (`src/numerico`).
- Tipos por JSDoc nas funções exportadas. As declarações em `types/` são geradas a partir deles e devem ser regeneradas quando uma assinatura pública mudar:

  ```bash
  npx -p typescript@5.6.3 tsc -p ferramentas/tipos.tsconfig.json
  ```

  O compilador é usado só nesse comando, sem entrar nas dependências do projeto.
- Nomes em português, como o domínio e o original.
- Comentários explicam o porquê, não repetem o código. Ao corrigir um comportamento do original, diga qual era e por que mudou.
- O núcleo não usa APIs do Node.js; acesso a disco fica em módulos separados (como `src/dados/fonte-arquivos.js`).
- As tabelas oficiais não são editadas à mão: alterações vêm do gerador (`ferramentas/gerar-dados.js`) aplicado aos scripts oficiais. Alíquotas embutidas ficam nos arquivos próprios, fora do manifesto.

## Relatando alíquotas incorretas e erros

Abra uma issue com o modelo correspondente:

- **Alíquota incorreta ou desatualizada**: indique o tributo, o período, o valor embutido, o valor correto e a fonte primária (lei, ato normativo ou publicação oficial).
- **Erro de cálculo**: informe a entrada (JSON), a data do fato gerador, o resultado obtido, o resultado esperado e a fundamentação.

Não inclua dados reais de clientes ou de empresas nas issues: elas são públicas. Troque valores, códigos de município e quaisquer identificadores por dados fictícios que reproduzam o problema.

Vulnerabilidades não devem ser abertas como issue: siga a [política de segurança](SECURITY.md).

## Commits

Mensagens curtas no imperativo, em português, descrevendo a mudança ("Corrige arredondamento da alíquota efetiva na compra governamental"). Uma mudança lógica por commit.

## Licença das contribuições

Ao contribuir, você concorda que sua contribuição seja distribuída sob a [licença MIT](LICENSE) do projeto.
