# Esquema do corpus de verificação

O corpus reúne os casos usados para verificar o motor contra a calculadora oficial (revisão 1.6.1, commit `150cccbe414d4a5edea703e4f7a424af5aa222c7`) sem executá-la. Há três classes de fonte, uma por arquivo:

| Classe | Arquivo | Conteúdo |
|---|---|---|
| L | `literais.json` | Valores esperados literais declarados nos testes do repositório oficial |
| R | `recursos.json` | Índice dos recursos de teste oficiais (entradas e saídas esperadas), com hash |
| D | `deducoes.json` | Casos de dedução manual DM-01 a DM-14, com passos executáveis |

Os literais são lidos do código dos testes oficiais, sem executá-los: cada um é um valor esperado declarado, não uma saída observada. Todo valor numérico do corpus é um texto decimal exato; nenhum passa por `Number`.

Os caminhos que começam por `src/` são relativos à raiz do repositório oficial; para conferi-los, defina `CALCULADORA_OFICIAL` com o caminho de um clone local. Os caminhos de cópia são relativos a `test/corpus`.

`integridade.test.js` verifica as regras desta página. `conferencia-deducoes.js` é o interpretador que recalcula os passos de `deducoes.json` com `src/numerico`.

## literais.json

Objeto com `versao_esquema` (inteiro), `calculadora_oficial` (`revisao`, `commit`), `descricao` e `literais` (arranjo). Cada elemento de `literais` é um valor esperado:

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `id` | texto | sim | Identificador estável `LIT-0001`, `LIT-0002`, em sequência. Novos registros entram no fim; um registro nunca muda de id |
| `classe` | texto | sim | Sempre `L` |
| `tabela` | texto | sim | Grupo do valor: `A` cálculo de item, `B` compras governamentais, `C` regressão e totais, `D` bases de cálculo, `E` pedágio, `F` consultas |
| `tst` | texto | sim | Identificador do arquivo de teste de origem (por exemplo `TST-1001`); os valores do mesmo arquivo compartilham o identificador |
| `origem.tipo` | texto | sim | `teste_java` ou `recurso_json` |
| `origem.arquivo` | texto | sim | Arquivo de teste Java que declara a asserção |
| `origem.metodo` | texto ou nulo | sim | Método de teste |
| `origem.linha` | inteiro ou nulo | não | Linha da asserção, quando lida diretamente do arquivo |
| `origem.linhas` | texto ou nulo | não | Faixas de linhas conferidas, quando as asserções passam por métodos auxiliares |
| `origem.recurso` | texto ou nulo | não | Arquivo JSON de recurso que contém o valor (tabelas B e C) |
| `cenario` | texto | sim | Entrada resumida do caso |
| `entrada_oficial` | texto ou nulo | sim | Arquivo de entrada no repositório oficial |
| `entrada_copia` | texto ou nulo | sim | Cópia da entrada em `test/corpus/entradas`, quando existe |
| `tributo` | texto ou nulo | sim | `CBS`, `IBS_UF`, `IBS_MUN`, `IBS`, `IS`, `BASE`, `MONOFASIA` ou nulo |
| `cClassTrib` | texto ou nulo | sim | Classificação tributária do item (ou do documento, nas consultas) |
| `cClassTribRegular` | texto ou nulo | sim | Classificação da tributação regular, quando há |
| `campo` | texto | sim | Nome do campo conferido, no vocabulário da saída do original |
| `valor_esperado` | texto | sim | Valor esperado como texto, na grafia do literal do teste (a escala é parte do valor). Para ausência, `null`; para status, o código ou `4xx` |
| `escala` | inteiro ou nulo | sim | Número de casas decimais do literal. Nulo quando a escala não se aplica (texto não numérico, inteiro, número comparado como `double`) |
| `tipo_comparacao` | texto | sim | Ver abaixo |
| `tolerancia` | texto | sim | Descrição da tolerância da comparação original |
| `oraculo_fraco` | booleano | sim | Verdadeiro quando a comparação arredonda o valor obtido à escala do literal e essa escala é menor que 2, de modo que o literal só prova uma faixa |
| `desativado` | booleano | sim | Verdadeiro quando o teste está `@Disabled`. Registro desativado não é oráculo |
| `observacao` | texto ou nulo | sim | Ressalvas do registro |

Tipos de comparação:

| Valor | Origem no teste original | Tolerância |
|---|---|---|
| `numerica_arredondada` | `AssertUtils.isEqualByComparingTo` | O valor obtido é arredondado à escala do literal (empate para o par) antes de comparar |
| `numerica_exata` | `isEqualByComparingTo` do AssertJ | Comparação decimal sem arredondamento; a escala é ignorada |
| `numerica_double` | `jsonPath(...).value(número)` | Número JSON comparado com um `double`; escala ignorada |
| `texto_exato` | `jsonPath(...).value("texto")` ou `content().json` | Igualdade de texto, inclusive a escala |
| `nulo` | `assertNull` | O campo deve estar ausente |
| `booleano` | `jsonPath(...)` com `true` ou `false` | Igualdade booleana |
| `inteiro` | `jsonPath(...)` com inteiro | Igualdade de inteiro |
| `status_http` | `status()` | Código ou classe de status |
| `contagem` | `hasSize` | Número de elementos |

Uso pelo motor: a regra de aceitação é a igualdade exata, sem a tolerância do original. Para `numerica_arredondada`, o texto esperado do motor é o literal traduzido para o formato de apresentação do campo (por exemplo, `ZERO` de um campo monetário vira `0.00`); a diferença de forma não é falha, a diferença de valor é.

## recursos.json

Objeto com `versao_esquema`, `calculadora_oficial` (`revisao`, `commit`, `raiz_relativa`), `descricao` e `recursos` (arranjo), um por arquivo de `src/test/resources`.

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `id` | texto | sim | Identificador estável `REC-0001`, em ordem alfabética do caminho |
| `classe` | texto | sim | Sempre `R` |
| `tst` | texto | sim | Identificador TST do recurso |
| `caminho_oficial` | texto | sim | Caminho relativo à raiz do repositório oficial |
| `papel` | texto | sim | `entrada`, `saida_esperada`, `entrada_invalida`, `configuracao`, `xml_esperado`, `xml_valido` ou `sem_consumidor` |
| `finalidade` | texto | sim | Para que o recurso serve |
| `bytes` | inteiro | sim | Tamanho do arquivo |
| `sha256` | texto | sim | Hash SHA-256 do arquivo original, em hexadecimal minúsculo |
| `consumidores` | arranjo de texto | sim | Classes de teste Java que referenciam o recurso (busca textual do nome ou do caminho) |
| `copiado` | booleano | sim | Verdadeiro quando há cópia em `test/corpus/entradas` |
| `copia.caminho` | texto | se copiado | Caminho da cópia, relativo a `test/corpus` |
| `copia.sha256` | texto | se copiado | Hash da cópia; deve ser igual a `sha256` |
| `motivo_sem_copia` | texto ou nulo | sim | Motivo da ausência de cópia |
| `totais_declarados` | objeto ou nulo | sim | Apenas em `saidas/Teste_Varios_Itens.json`: totais do gabarito, em texto, com o caminho do campo como chave |
| `resumo` | objeto ou nulo | sim | Apenas no gabarito: itens na entrada, objetos na saída, data de emissão e campos fora da comparação |

Regra de cópia: são copiadas as entradas e saídas esperadas pequenas da pasta `entradas/calculoscorretos` (casos por classificação, compras governamentais, observabilidade e totais), preservando o nome e a subpasta. Não são copiados arquivos acima de 200 KB nem a entrada da regressão de 262 itens. A saída `saidas/Teste_Varios_Itens.json` (420 KB) é apenas referenciada, com hash e totais.

## deducoes.json

Objeto com `versao_esquema`, `descricao` e `deducoes` (arranjo de 14 elementos, `DM-01` a `DM-14`).

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `id` | texto | sim | `DM-01` a `DM-14`, descritos em `docs/verificacao.md` |
| `classe` | texto | sim | Sempre `D` |
| `titulo` | texto | sim | Descrição curta do caso |
| `origem` | objeto | sim | `documento` e `secao` onde o caso é descrito |
| `revisao_segunda_pessoa` | booleano | sim | Falso até que uma segunda pessoa refaça a dedução |
| `resultado_esperado` | texto | sim | Resumo textual dos resultados dos casos |
| `conferencia` | objeto | sim | `situacao` (`CONFERE`, `DIVERGE` ou `NAO_APLICAVEL`), `metodo`, `passos_conferidos`, `divergencias` e, quando não aplicável, `motivo` |
| `observacao` | texto ou nulo | sim | Ressalvas sobre o caso |
| `casos` | arranjo | sim | Casos numéricos da dedução |

Cada caso:

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | texto | Por exemplo `DM-01.3` |
| `descricao` | texto | Enunciado do caso |
| `entrada` | objeto | Dados de entrada; valores numéricos como texto |
| `passos` | arranjo | Passos da dedução, na ordem |
| `resultados` | arranjo | Resultados do caso: `campo`, `passo` (id do passo que o produz) e `valor` (texto) |
| `resultado_esperado` | texto | Valor do único resultado ou lista `campo=valor` |

Cada passo tem `id` e `descricao`. Os passos executáveis têm também `op`, `args` (decimais em texto ou referências `$id` a passos anteriores), `parametros` (opcional) e `esperado` (texto do resultado, com a escala exata). Passos sem `op` são explicações. Operações: `ler`, `somar`, `subtrair`, `multiplicar` (exatas), `arredondar` (escala em `parametros.escala`), `arredondar_interno` (escala 8), `dividir_por_cem` (escala 8), `dividir_34` (34 dígitos significativos), `deslocar_virgula`, `piso_zero`, `meio_para_cima`, `moeda`, `aliquota`, `quantidade`, `texto_bigdecimal`, `digitos`, `numero_binario`, `expansao_binaria_exata`, `igual`, `serializar_moeda`, `aviso_dados_simulados`, `avisos_alcancaveis`, `aliquota_por_prefixo`, `excecao_b_redundante`, `cobertura_regressao` e `soma_exibida_gabarito`. As duas últimas leem arquivos do repositório oficial.

A conferência recalcula cada passo com `src/numerico` e compara o texto obtido com `esperado`. O recálculo não usa o texto esperado para obter o resultado.

## Regras verificadas por `integridade.test.js`

1. Os ids de `literais.json` e `recursos.json` são únicos e sequenciais.
2. Todo literal tem classe, tabela, teste, cenário, campo, tolerância, tipo de comparação conhecido, `oraculo_fraco` e `desativado` booleanos e origem.
3. `valor_esperado` é sempre texto.
4. Só a comparação `numerica_arredondada` com escala menor que 2 pode ser oráculo fraco.
5. Os hashes de todos os recursos coincidem com os arquivos do repositório oficial, lidos apenas para calcular o hash.
6. Cada cópia existe, tem o hash registrado e o mesmo hash do original.
7. Arquivos acima de 200 KB não são copiados.
8. `deducoes.json` contém DM-01 a DM-14, todos com `revisao_segunda_pessoa` falso, resultado em texto e conferência registrada, e o recálculo com o módulo numérico confirma a situação.

Sem a variável de ambiente `CALCULADORA_OFICIAL` apontando para um clone do repositório oficial, as verificações que dependem dele são ignoradas.
