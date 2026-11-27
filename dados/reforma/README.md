# Dados curados da Reforma Tributária do Consumo

Esta pasta traz os dados curados da base [dados-reforma-tributaria](https://github.com/yangoocontabilidade/dados-reforma-tributaria), edição 0.1.0, com data de corte em 26/11/2026. Eles acompanham a calculadora como referência e não são lidos pelo cálculo: as alíquotas que o cálculo usa estão nos arquivos da pasta acima (ver [docs/aliquotas.md](../../docs/aliquotas.md)).

| Arquivo | Conteúdo |
|---|---|
| `registros.json` | Os 203 parâmetros curados, de todos os grupos |
| `aliquotas/registros.json` | Alíquotas de CBS e IBS por ano de transição |
| `cbs/aliquotas.json` | Alíquotas e cenários da CBS |
| `ibs/estadual`, `ibs/municipal`, `ibs/referencia` | Alíquotas do IBS e cadastro dos entes (27 UFs e 5.571 localidades) |
| `imposto-seletivo/registros.json` | Parâmetros do Imposto Seletivo (MP 1.399/2026) |
| `reducoes/registros.json` | Reduções de alíquota |
| `cashback/registros.json` | Devolução de tributos a pessoas físicas |
| `creditos/registros.json` | Créditos |
| `simples-nacional/` | Simples Nacional, com os anexos legais e as faixas futuras candidatas |
| `mei/registros.json`, `nanoempreendedor/registros.json` | MEI e nanoempreendedor |
| `regimes-especificos/registros.json` | Regimes específicos |
| `transicao/registros.json` | Marcos da transição |
| `estimativas/registros.json` | Estimativas e cálculos técnicos de órgãos oficiais |
| `regras/catalogo.json` | Catálogo de regras |
| `fontes.json` | As 108 fontes catalogadas |
| `pendencias.json` | Valores não determinados na data de corte |
| `beneficios/`, `documentos-fiscais/` | Indicações de onde esses temas estão tratados |

Cada registro traz o valor como texto, a unidade, a situação jurídica (`status`), a fonte, a fundamentação e a vigência. As principais situações:

| Situação | Significado |
|---|---|
| `OFICIAL_VIGENTE` | Dispositivo legal existente na data de corte |
| `OFICIAL_FUTURA` | Norma publicada, com efeitos futuros |
| `OFICIAL_FUTURA_CONDICIONADA` | Norma publicada, com efeitos condicionados |
| `CALCULO_TECNICO_OFICIAL` | Cálculo de órgão oficial, ainda não necessariamente fixado |
| `ESTIMATIVA_OFICIAL` | Estimativa publicada por órgão oficial |
| `MP_EFEITOS_FUTUROS` | Medida provisória com efeitos tributários futuros, sujeita a tramitação |
| `SIMULACAO` | Hipótese para cálculo, sem caráter vinculante |
| `PENDENTE` | Valor não determinado na data de corte: fica nulo, nunca zero |

O dicionário completo dos campos está na base de origem. Os dados não são atualizados automaticamente e podem conter erros; veja o [aviso legal](../../AVISO-LEGAL.md).
