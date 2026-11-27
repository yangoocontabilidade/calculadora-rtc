/**
 * Deriva o nome do campo a partir do nome da coluna: remove o prefixo da tabela e usa
 * camelCase. Chaves estrangeiras e códigos de outras tabelas recebem o nome da entidade
 * referenciada (`ALPA_UF_CD` vira `uf`, `TRST_TBTO_ID` vira `tributoId`).
 *
 * @param {string} coluna
 */
export function nomeDoCampo(coluna: string): any;
/**
 * Converte o JSON de uma tabela em linhas imutáveis com campos nomeados. Valores de colunas
 * decimais, que o arquivo guarda como texto, viram `Decimal`.
 *
 * @param {string} tabela nome da tabela, igual ao nome do arquivo sem extensão
 * @param {any} conteudo JSON no formato `{ procedencia, colunas, linhas }`
 * @returns {ReadonlyArray<Readonly<Record<string, any>>>}
 */
export function converterTabela(tabela: string, conteudo: any): ReadonlyArray<Readonly<Record<string, any>>>;
