# Changelog

Todas as mudanças relevantes do projeto são registradas aqui. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto adota o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

Cada versão do motor indica a versão da calculadora oficial que reproduz.

## [Não publicado]

## [0.1.0] - 2026-11-26

Primeira versão. Reproduz a calculadora oficial do regime regular na versão 1.6.1 (commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`).

### Adicionado

- Módulo numérico com decimal exato sobre `BigInt`, arredondamento *half even*, divisão com 34 dígitos significativos e a forma textual do `BigDecimal`.
- Dados fiscais em JSON gerados a partir dos scripts SQL oficiais (54 tabelas), com manifesto de hashes, aviso de procedência e o gerador em `ferramentas/`.
- Consultas aos dados com as regras de vigência do original.
- Avaliador próprio das expressões de cálculo dos tratamentos tributários.
- Cálculo de CBS, IBS estadual, IBS municipal e Imposto Seletivo por item.
- Cálculo da operação, totais, compras governamentais, tributação regular, diferimento e alíquotas nominais (cálculo simulado).
- Modo de observabilidade, com erros por item.
- Memória de cálculo em texto.
- Serialização JSON com a ordem de campos e a formatação do original; leitura de JSON com decimais exatos; validação de estrutura da entrada.
- Catálogo de erros com códigos, títulos, mensagens e respostas no formato da API oficial.
- Bases de cálculo: unificada de NF-e e NFC-e, mercadorias, NFS-e simples e unificada de NFS-e.
- Pedágio.
- As 33 consultas de dados abertos.
- Geração do grupo de tributação em XML para sete documentos fiscais.
- Suíte de 1.886 testes, com a regressão oficial de 262 itens, os valores esperados dos testes oficiais e as deduções manuais.
