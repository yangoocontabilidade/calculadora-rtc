# Como contribuir

Obrigado pelo interesse em contribuir com o motor-rtc. Este guia reúne os princípios do projeto e o que se espera de uma contribuição.

## Princípio do projeto

O motor existe para dar **os mesmos resultados da calculadora oficial** na versão que ele acompanha (hoje, a 1.6.1). Por isso, toda mudança de comportamento precisa apontar a evidência no código ou nos dados oficiais. "Parece mais correto" não basta: se a calculadora oficial faz diferente, o motor faz igual, e a diferença é documentada.

Isso vale também para defeitos do original. Quando a calculadora oficial tem um comportamento acidental (uma mensagem com formato inválido, uma data lida da coluna errada), o motor o reproduz e registra o motivo num comentário. Correções desse tipo só entram como opção explícita, nunca como mudança silenciosa.

## Ambiente

- Node.js 22 ou superior.
- Nenhuma dependência para instalar.
- Opcional, mas recomendado: um clone da calculadora oficial na revisão acompanhada, para rodar os testes de equivalência.

```bash
git clone https://github.com/ReceitaFederal/calculadora-rtc-regime-regular ../calculadora-oficial
git -C ../calculadora-oficial checkout 150cccbe414d4a5edea703e4f7a424af5aa222c7
CALCULADORA_OFICIAL=../calculadora-oficial npm test
```

Sem `CALCULADORA_OFICIAL`, os testes que leem arquivos do repositório oficial são pulados.

## Antes de abrir um pull request

1. Rode `npm test` com `CALCULADORA_OFICIAL` definida. Todos os testes devem passar.
2. Inclua testes para o comportamento novo ou corrigido. Para comportamento do original, prefira um valor esperado tirado de um teste ou arquivo oficial; na falta dele, uma dedução manual com os passos registrados.
3. Atualize a documentação em `docs/` e o [CHANGELOG](CHANGELOG.md) na seção "Não publicado".
4. Descreva no pull request a evidência: arquivo e linhas do código oficial, script SQL ou teste.

Para mudanças grandes, abra uma issue antes, para combinar a abordagem. Os mantenedores avaliam cada contribuição conforme o objetivo do projeto e a própria disponibilidade, e nem toda proposta é aceita.

## Regras de código

- JavaScript ES2022 em módulos ECMAScript, sem dependências e sem etapa de compilação.
- Nenhum valor de cálculo passa por `Number`: use `Decimal` (`src/numerico`).
- Tipos por JSDoc nas funções exportadas.
- Nomes em português, como o domínio e o original.
- Comentários explicam o porquê, não repetem o código. Ao reproduzir um comportamento particular do original, diga qual é e por quê.
- O núcleo não usa APIs do Node.js; acesso a disco fica em módulos separados (como `src/dados/fonte-arquivos.js`).
- Dados fiscais não são editados à mão: alterações vêm do gerador (`ferramentas/gerar-dados.js`) aplicado aos scripts oficiais.

## Relatando divergências

Se um resultado do motor difere da calculadora oficial, abra uma issue com o modelo de divergência e informe:

- a entrada (JSON) e a data do fato gerador;
- o resultado do motor e o resultado oficial;
- a versão da calculadora oficial usada na comparação.

Divergências com versões posteriores à acompanhada são esperadas enquanto o motor não acompanhar a versão mais nova; ainda assim, o relato ajuda a avaliar uma atualização.

Não inclua dados reais de clientes ou de empresas nas issues: elas são públicas. Troque valores, códigos de município e quaisquer identificadores por dados fictícios que reproduzam a divergência.

Vulnerabilidades não devem ser abertas como issue: siga a [política de segurança](SECURITY.md).

## Commits

Mensagens curtas no imperativo, em português, descrevendo a mudança ("Corrige arredondamento da alíquota efetiva na compra governamental"). Uma mudança lógica por commit.

## Licença das contribuições

Ao contribuir, você concorda que sua contribuição seja distribuída sob a [licença MIT](LICENSE) do projeto.
