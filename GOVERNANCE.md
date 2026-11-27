# Governança

## Objetivo

O motor-rtc mantém uma reimplementação em JavaScript da calculadora oficial do regime regular da Reforma Tributária do Consumo, com equivalência verificável. As decisões do projeto partem desse objetivo: fidelidade ao original antes de conveniência.

## Papéis

- **Mantenedores**: revisam e aceitam contribuições, decidem sobre o planejamento, publicam versões e aplicam o código de conduta. A lista está em [MAINTAINERS.md](MAINTAINERS.md).
- **Contribuidores**: qualquer pessoa que abre issues, revisa código ou envia pull requests.

O projeto é mantido pela Yangoo Contabilidade Digital, que conduz o trabalho conforme a própria disponibilidade. Os papéis acima organizam o projeto e não criam obrigação de atualização, de correção nem de prazo perante quem usa o motor (ver o [aviso legal](AVISO-LEGAL.md)).

## Tomada de decisão

- Mudanças comuns (correções, testes, documentação) precisam da aprovação de um mantenedor.
- Mudanças de comportamento do cálculo precisam da evidência no código ou nos dados oficiais e de um teste que a demonstre.
- Mudanças de arquitetura, de contrato público ou da versão da calculadora oficial acompanhada são discutidas em issue antes do pull request e registradas no [CHANGELOG](CHANGELOG.md) e, quando for o caso, em [docs/decisoes.md](docs/decisoes.md).
- Os mantenedores buscam consenso. Não havendo, a decisão final cabe à Yangoo Contabilidade Digital.

## Versões

- O projeto segue o [Versionamento Semântico](https://semver.org/lang/pt-BR/).
- Mudança de resultado de cálculo causada por atualização da calculadora oficial ou dos dados é, no mínimo, uma versão menor, e o CHANGELOG indica a versão oficial reproduzida.
- Versões são marcadas com tags `vMAJOR.MINOR.PATCH`.

## Entrada e saída de mantenedores

A Yangoo Contabilidade Digital pode convidar para mantenedor quem tiver histórico consistente de contribuições e revisões. Um mantenedor pode deixar o papel a qualquer momento, avisando em issue.

## Nome e marca

A licença MIT cobre o código e os dados do projeto. O nome e a marca Yangoo não fazem parte da licença: versões derivadas podem usar o código livremente, mas não devem se apresentar como mantidas ou endossadas pela Yangoo Contabilidade Digital.
