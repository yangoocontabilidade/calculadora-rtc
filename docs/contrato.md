# Contrato de entrada e saída

A calculadora recebe e devolve os mesmos JSON da API oficial. Isso permite trocar a chamada à API por uma chamada local sem mudar o resto do sistema. As informações que a calculadora-rtc acrescenta, como as alíquotas aplicadas, vêm ao lado do resultado, e não dentro dele.

## Entrada da operação

```json
{
  "id": "6194602ea71cbf9431c236de4409d920",
  "versao": "0.0.1",
  "dhFatoGerador": "2027-01-05T13:45:00-03:00",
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
      "impostoSeletivo": { "cst": "000", "cClassTrib": "000001", "baseCalculo": 200.00 },
      "aliquotasNominais": { "cbs": "8.8", "impostoSeletivo": { "adValorem": "25" } }
    }
  ]
}
```

- `dhFatoGerador`: formato `yyyy-MM-ddTHH:mm:ss±HH:MM` ou com `Z`, com fração de segundo opcional. Valor fora do formato ou data inexistente é corpo ilegível (400).
- `aliquotasNominais` (`cbs`, `ibsEstadual`, `ibsMunicipal` e, com Imposto Seletivo, `impostoSeletivo.adValorem` e `impostoSeletivo.adRem`) é recusado antes de 2027, quando as alíquotas vêm dos dados oficiais. A partir de 2027 é opcional: cada componente informado prevalece, e os ausentes recebem as alíquotas embutidas.
- `combustivel` é exigido nos itens monofásicos (cClassTrib 620001 a 620006) e ignorado nos demais. Campos: `codigo`, `biocombustivel`, `percentualBiocombustivel`, `variacaoPontoPercentual`, `adRemCbs`, `adRemCbsBiocombustivel`, `adRemIbs` e `adRemIbsBiocombustivel` (ver [aliquotas.md](aliquotas.md#monofasia-dos-combustíveis)).
- Números podem vir como número JSON ou como texto; `lerOperacaoJson` preserva a escala escrita.
- A estrutura é validada antes do cálculo, com as regras dos modelos de entrada do original (obrigatórios, tamanhos, limites, dígitos), mais as do grupo `combustivel`. A opção `validador: null` desliga essa validação.
- Itens com o mesmo `numero` são recusados.

## Saída

`serializarResultado` (ou `resultadoParaJson`) produz o JSON da API: decimais como texto formatado, campos nulos omitidos, a mesma ordem de campos de cada grupo e os grupos `oper`, `objetos` e `total`. O texto produzido para a regressão oficial de 262 itens é idêntico ao gabarito oficial.

As respostas das bases de cálculo, do pedágio e dos dados abertos usam `paraJsonComDecimais`, que escreve decimais como números JSON com a forma do `BigDecimal` (por exemplo `870.00000000` ou `0E-8`), como o original faz nos campos sem formatação própria.

## Alíquotas aplicadas

`calcularOperacao` devolve `{ resultado, aliquotasAplicadas, avisoDadosSimulados }`, e `calcularTributosDetalhado`, `{ resultado, aliquotasAplicadas }`. `calcularTributos` devolve só o resultado. Cada elemento de `aliquotasAplicadas` corresponde a um item:

```json
{
  "nObj": 1,
  "cbs": { "valor": "11.2", "situacao": "PROJECAO", "fundamentacao": "...", "fonte": "https://..." },
  "ibsEstadual": { "valor": "0.05", "situacao": "OFICIAL", "fundamentacao": "LC 214/2025, art. 344", "fonte": "https://..." },
  "ibsMunicipal": { "valor": "0.05", "situacao": "OFICIAL", "fundamentacao": "LC 214/2025, art. 344", "fonte": "https://..." },
  "impostoSeletivo": null,
  "monofasia": null
}
```

| Situação | Significado |
|---|---|
| `OFICIAL` | Fixada em lei ou ato normativo publicado |
| `PROJECAO` | Estimativa da calculadora, pela metodologia de [aliquotas.md](aliquotas.md) |
| `LEI_DO_ENTE` | Registrada a partir de lei de Estado ou Município |
| `INFORMADA` | Informada na entrada |
| `MP_EFEITOS_FUTUROS` | Prevista em medida provisória (Imposto Seletivo) |

O pedágio devolve `aliquotasAplicadas` por trecho, com o campo `numero` do trecho.

Item calculado com alíquota projetada, informada ou de medida provisória sai com `calculoSimulado: true`.

## Erros

Todo erro tem o tipo da exceção do original. `paraRespostaDeErro(erro, { baseUrl, instante })` devolve o corpo de erro da API:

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
| Corpo ilegível, parâmetro ausente ou inválido, NCM ou NBS fora do formato, ROC incompatível com o documento | 400 |
| Entidade não encontrada (NCM, classificação, município, alíquota, tributo da situação tributária) | 404 |
| Regra de negócio violada, inclusive base negativa, item repetido e alíquota de combustível ausente | 422 |
| Erro sem tratador próprio | 500, "Erro de sistema não previsto" |

As mensagens seguem o catálogo oficial, com uma exceção: a do `CAL-007` (classificação sem tratamento implementado) mantém a primeira frase, "A classificação tributária {código} ainda não possui tratamento tributário implementado na Calculadora.", sem a segunda, que no original anuncia a funcionalidade para uma versão futura.

No modo de observabilidade, `calcularTributosComObservabilidade` devolve cada item com `estadoItem` (`CALCULADO`, `CALCULO_SIMULADO`, `INCONSISTENCIA_ENTRADA`, `FALHA_TECNICA`, `NAO_IMPLEMENTADO`) e a lista `erros` com `type`, `title`, `code`, `pointer` (JSON Pointer, também para campos aninhados) e `detail`. O item sai como `CALCULO_SIMULADO` pelo mesmo critério do `calculoSimulado` do modo normal: alíquota informada, projetada ou de medida provisória. Erros que impedem a operação inteira lançam `ErrosDoCalculo`.

## Aviso de dados simulados

`calcularOperacao` devolve em `avisoDadosSimulados` o valor do cabeçalho `x-warning-dados-simulados` da API oficial. Em 2026, o valor é 5 para os CST 010, 220 e 221 e nulo nos demais. A partir de 2027, segue os casos documentados: 6 quando algum item informa alíquota, 4 para compra governamental com Imposto Seletivo, 3 para Imposto Seletivo, 2 para compra governamental e 1 nos demais casos.

## Textos não confirmados

- As mensagens padrão das violações de estrutura (por exemplo "não deve ser nulo") vêm, no original, do provedor de validação e do idioma da JVM. A calculadora usa uma tabela em português do Brasil, substituível; também há uma tabela em inglês.
- O detalhe da resposta de corpo ilegível, no original, inclui prefixo e localização gerados pela biblioteca de leitura de JSON; a calculadora devolve só a mensagem principal.
