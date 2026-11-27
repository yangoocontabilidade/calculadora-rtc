# Contrato de entrada e saída

O motor recebe e devolve os mesmos JSON da API oficial. Isso permite trocar a chamada à API por uma chamada local sem mudar o resto do sistema.

## Entrada da operação

```json
{
  "id": "6194602ea71cbf9431c236de4409d920",
  "versao": "0.0.1",
  "dhFatoGerador": "2026-01-05T13:45:00-03:00",
  "municipio": 4314902,
  "uf": "RS",
  "tpDoc": 55,
  "gCompraGov": { "tpEnteGov": 1, "tpOperGov": 1 },
  "itens": [
    {
      "numero": 1,
      "ncm": "24021000",
      "cst": "000",
      "cClassTrib": "000001",
      "baseCalculo": 200.00,
      "quantidade": 1,
      "unidade": "UN",
      "impostoSeletivo": { "cst": "000", "cClassTrib": "000001", "baseCalculo": 200.00 }
    }
  ]
}
```

- `dhFatoGerador`: formato `yyyy-MM-ddTHH:mm:ss±HH:MM` ou com `Z`, sem fração de segundo. Valor fora do formato ou data inexistente é corpo ilegível (400), com a mensagem do original.
- `aliquotasNominais` (`cbs`, `ibsEstadual`, `ibsMunicipal` e, com Imposto Seletivo, `impostoSeletivo.adValorem` e `impostoSeletivo.adRem`) é recusado antes de 2027, quando as alíquotas vêm dos dados, e exigido a partir de 2027 quando o CST pede o grupo IBS/CBS ou o item tem Imposto Seletivo.
- Números podem vir como número JSON ou como texto; `lerOperacaoJson` preserva a escala escrita.
- A estrutura é validada antes do cálculo, com as regras dos modelos de entrada do original (obrigatórios, tamanhos, limites, dígitos). A opção `validador: null` desliga essa validação.

## Saída

`serializarResultado` (ou `resultadoParaJson`) produz o JSON da API: decimais como texto formatado, campos nulos omitidos, a mesma ordem de campos de cada grupo e os grupos `oper`, `objetos` e `total`. O texto produzido para a regressão oficial de 262 itens é idêntico ao gabarito oficial.

As respostas das bases de cálculo, do pedágio e dos dados abertos usam `paraJsonComDecimais`, que escreve decimais como números JSON com a forma do `BigDecimal` (por exemplo `870.00000000` ou `0E-8`), como o original faz nos campos sem formatação própria.

## Erros

Todo erro do motor tem o tipo da exceção do original. `paraRespostaDeErro(erro, { baseUrl, instante })` devolve o corpo de erro da API:

```json
{
  "type": "https://exemplo/errors/ncm-nao-encontrada",
  "title": "NCM não encontrada",
  "status": 404,
  "detail": "NCM de código 1 não encontrada para a data 2027-01-01",
  "timestamp": "2027-01-05T12:00:00.000Z"
}
```

| Situação | Status |
|---|---|
| Campos inválidos (validação de estrutura) | 400, título "Campos inválidos." |
| Corpo ilegível, parâmetro ausente ou inválido | 400 |
| Entidade não encontrada (NCM, classificação, município, alíquota) | 404 |
| Regra de negócio violada | 422 |
| Erro sem tratador próprio no original | 500, "Erro de sistema não previsto" |

No modo de observabilidade, `calcularTributosComObservabilidade` devolve cada item com `estadoItem` (`CALCULADO`, `CALCULO_SIMULADO`, `INCONSISTENCIA_ENTRADA`, `FALHA_TECNICA`, `NAO_IMPLEMENTADO`) e a lista `erros` com `type`, `title`, `code`, `pointer` e `detail`. Erros que impedem a operação inteira lançam `ErrosDoCalculo`.

## Aviso de dados simulados

O original devolve o cabeçalho `x-warning-dados-simulados` em alguns casos (operações a partir de 2027, alíquotas fictícias, cálculo simulado). `calcularOperacao` devolve esse valor em `avisoDadosSimulados`, com os mesmos códigos.

## Textos não confirmados

- As mensagens padrão das violações de estrutura (por exemplo "não deve ser nulo") vêm, no original, do provedor de validação e do idioma da JVM. O motor usa uma tabela em português do Brasil, substituível; também há uma tabela em inglês.
- O detalhe da resposta de corpo ilegível, no original, inclui prefixo e localização gerados pela biblioteca de leitura de JSON; o motor devolve só a mensagem principal.
