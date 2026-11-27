# Política de segurança

## Versões com suporte

Apenas a versão mais recente do motor recebe correções de segurança.

| Versão | Suporte |
|---|---|
| 0.1.x | Sim |

## Relatando uma vulnerabilidade

Não abra issue pública para vulnerabilidades. Use o relato privado do GitHub (aba **Security**, opção **Report a vulnerability**) ou o e-mail yangooassessoria@gmail.com.

Inclua, se possível:

- descrição do problema e do impacto;
- passos ou entrada para reproduzir;
- versão do motor e do Node.js ou navegador.

Procuramos confirmar o recebimento em até 7 dias e manter quem relatou informado sobre a análise. Depois de publicada a correção, o relato pode ser divulgado com crédito a quem o fez, se essa pessoa desejar.

## O que relatar por este canal

Não há vulnerabilidades conhecidas. Use este canal se encontrar um problema dos tipos abaixo:

- Execução de código a partir de uma entrada (o avaliador de expressões não usa `eval` e aceita apenas uma gramática restrita; qualquer escape é vulnerabilidade).
- Consumo descontrolado de memória ou processamento a partir de uma entrada pequena.
- Leitura de arquivos fora da pasta de dados pela fonte de arquivos.
- Comprometimento da integridade dos dados distribuídos (o manifesto em `dados/MANIFESTO.json` traz o SHA-256 de cada arquivo).

Divergências de cálculo em relação à calculadora oficial não são vulnerabilidades: relate-as como issue comum, com o modelo de divergência.

## Uso dos resultados

O motor reproduz a calculadora oficial, mas seus resultados não têm valor oficial. Quem o integra em sistemas de emissão de documentos fiscais é responsável por validar os resultados com os canais oficiais.
