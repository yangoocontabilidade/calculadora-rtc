# Verificação

A suíte usa o executor de testes nativo do Node.js (`node --test`) e tem 1.954 testes. Parte deles compara a calculadora com arquivos do repositório oficial e precisa de um clone local:

```bash
git clone https://github.com/ReceitaFederal/calculadora-rtc-regime-regular ../calculadora-oficial
git -C ../calculadora-oficial checkout 150cccbe414d4a5edea703e4f7a424af5aa222c7
CALCULADORA_OFICIAL=../calculadora-oficial npm test
```

Sem `CALCULADORA_OFICIAL`, esses testes são pulados e os demais rodam normalmente.

## Organização

| Pasta | O que verifica |
|---|---|
| `test/aliquotas` | Alíquotas embutidas: projeções recalculadas a partir das premissas, alíquotas próprias, Imposto Seletivo por NCM, alíquota fixa e monofasia |
| `test/numerico` | Decimal, arredondamento, formatação, leitura de JSON decimal |
| `test/expressoes` | Analisador e avaliador; as 21 expressões reais dos dados |
| `test/dados` | Integridade dos arquivos (hash, estrutura) e consultas |
| `test/erros` | Catálogo, mensagens e corpos de resposta |
| `test/calculo` | Cálculo de um tributo e memória de cálculo |
| `test/operacao` | Item, operação, observabilidade, estrutura da entrada, regressão de 262 itens |
| `test/contrato` | Serialização JSON e texto idêntico ao gabarito oficial |
| `test/bases`, `test/pedagio` | Bases de cálculo e pedágio, com os testes de controlador oficiais |
| `test/dados-abertos` | Consultas de dados abertos, com os testes de controlador oficiais |
| `test/xml` | Geração de XML contra os exemplos oficiais |
| `test/corpus` | Corpus de verificação e sua integridade |

## Oráculos

**Regressão de 262 itens.** O repositório oficial tem uma entrada com 262 itens e o resultado esperado. A calculadora produz o mesmo JSON, caractere por caractere, inclusive a ordem dos campos e os 738 textos de memória de cálculo (o campo `calculoSimulado`, posterior ao gabarito, é desconsiderado, como no teste oficial).

**Valores esperados dos testes Java.** `test/corpus/literais.json` reúne 851 valores escritos nas asserções dos testes oficiais, com o arquivo, o método e a linha de origem, a forma de comparação usada pelo teste original e marcações de oráculo fraco (valor ecoado da entrada) e de teste desativado. O esquema está em `test/corpus/esquema.md`.

**Testes de controlador lidos do repositório.** Para as bases de cálculo e os dados abertos, um extrator lê os arquivos de teste Java, monta a requisição de cada método e confere as mesmas expectativas (`status`, `jsonPath` e comparadores). Os métodos que o extrator não consegue ler ficam registrados com o motivo e são transcritos à mão ou excluídos.

**Exemplos oficiais.** A resposta da base unificada documentada no repositório oficial e os XML de exemplo dos sete documentos saem idênticos.

**Recursos com hash.** `test/corpus/recursos.json` indexa 121 recursos de teste oficiais com SHA-256; as cópias pequenas em `test/corpus/entradas` são conferidas contra o original.

## Correções e implementações

As correções e as implementações novas não têm gabarito oficial. Cada uma tem testes que registram o comportamento da calculadora oficial, descrito em [achados.md](achados.md), e o comportamento corrigido, com valores deduzidos da legislação e das alíquotas publicadas. Exemplos: o diferimento parcial (40% sobre 100 resultam em devido de 60), a soma das parcelas da alíquota fixa igual ao montante legal em vários anos, a CBS da gasolina em 2027 (1.000 L × R$ 0,7925 = R$ 792,50) e as projeções do IBS recalculadas a partir da participação do ICMS e do ISS.

Nenhum item da regressão oficial de 262 itens passa por um defeito corrigido, e por isso ela continua idêntica ao gabarito.

## Deduções manuais

Para casos-limite sem valor esperado no repositório oficial, o resultado foi deduzido à mão pelas regras do `BigDecimal` e registrado em `test/corpus/deducoes.json` como passos executáveis. O teste recalcula cada passo com o módulo numérico, sem usar o texto esperado para obter o resultado.

| Caso | Assunto |
|---|---|
| DM-01 | Empate a duas casas em decimal exato |
| DM-02 | Empate no valor do tributo (CST 000, 2027, base 12.50, CBS nominal 1.0000) |
| DM-03 | Divisão `pBio/(1-pBio)` com 34 dígitos significativos |
| DM-04 | Limite de 34 dígitos em adição, subtração e multiplicação |
| DM-05 | Literais decimais convertidos via `Double` no original |
| DM-06 | Total com muitos itens de escala 8 contra soma de itens arredondados |
| DM-07 | Compra governamental com transferência de CBS de 10, 20, 30, 40 e 100% |
| DM-08 | Forma textual dos valores na memória de cálculo |
| DM-09 | Valor negativo que arredonda para zero na serialização |
| DM-10 | Diferimento: dedução em duplicidade e piso zero |
| DM-11 | Aviso de dados simulados: ramos inalcançáveis |
| DM-12 | Classificações sem valor esperado próprio |
| DM-13 | Ordem do erro no modo normal com vários itens inválidos (escolha de projeto: o primeiro item na ordem de entrada) |
| DM-14 | Prefixo mais longo e exceções duplas para Imposto Seletivo e aplicabilidade |

As deduções DM-10 e DM-11 descrevem o comportamento da calculadora oficial e documentam a diferença em relação à calculadora-rtc, que corrige os dois pontos. As deduções ainda não passaram por revisão independente (ver o [ROADMAP](../ROADMAP.md)).

## Sensibilidade dos testes

As comparações foram conferidas contra versões deliberadamente alteradas do cálculo, para garantir que detectam diferenças. Por exemplo, uma mudança na base do Simples Nacional da NFS-e faz 17 casos falharem, e a inversão de um indicador nos dados abertos faz 20 falharem.
