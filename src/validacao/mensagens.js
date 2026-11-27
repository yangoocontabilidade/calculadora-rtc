/*
 * Textos padrão das violações. O original não os define: usa os do provedor de validação, no
 * idioma da JVM. As duas tabelas seguem os arquivos de mensagens do provedor em português do
 * Brasil e em inglês. `{nome}` é substituído pelo atributo da regra; em DecimalMin e DecimalMax,
 * `{inclusivo}` vira o trecho de "ou igual a" quando a regra inclui o limite.
 */

export const MENSAGENS_PT_BR = Object.freeze({
  NotNull: 'não deve ser nulo',
  NotEmpty: 'não deve estar vazio',
  NotBlank: 'não deve estar em branco',
  Size: 'tamanho deve ser entre {min} e {max}',
  Min: 'deve ser maior que ou igual à {value}',
  Max: 'deve ser menor que ou igual à {value}',
  DecimalMin: 'deve ser maior que {inclusivo}{value}',
  DecimalMax: 'deve ser menor que {inclusivo}{value}',
  DecimalInclusivo: 'ou igual a ',
  Digits: 'valor numérico fora do limite (<{integer} dígitos>.<{fraction} dígitos> esperado)',
  Pattern: 'deve corresponder a "{regexp}"',
  Positive: 'deve ser maior que 0',
  PositiveOrZero: 'deve ser maior que ou igual à 0',
});

export const MENSAGENS_EN = Object.freeze({
  NotNull: 'must not be null',
  NotEmpty: 'must not be empty',
  NotBlank: 'must not be blank',
  Size: 'size must be between {min} and {max}',
  Min: 'must be greater than or equal to {value}',
  Max: 'must be less than or equal to {value}',
  DecimalMin: 'must be greater than {inclusivo}{value}',
  DecimalMax: 'must be less than {inclusivo}{value}',
  DecimalInclusivo: 'or equal to ',
  Digits: 'numeric value out of bounds (<{integer} digits>.<{fraction} digits> expected)',
  Pattern: 'must match "{regexp}"',
  Positive: 'must be greater than 0',
  PositiveOrZero: 'must be greater than or equal to 0',
});

/**
 * Texto da violação: a mensagem própria da regra, quando o original a declara, ou a da tabela.
 * @param {{ anotacao: string, mensagem?: string, [atributo: string]: unknown }} regra
 * @param {Record<string, string>} tabela
 */
export function mensagemDaRegra(regra, tabela) {
  if (regra.mensagem !== undefined) return regra.mensagem;
  const modelo = tabela[regra.anotacao];
  if (modelo === undefined) throw new TypeError(`Sem mensagem para a regra ${regra.anotacao}`);
  const inclusivo = regra.inclusive ? tabela.DecimalInclusivo ?? '' : '';
  return modelo.replace(/\{(\w+)}/g, (marcador, nome) => {
    if (nome === 'inclusivo') return inclusivo;
    return Object.hasOwn(regra, nome) ? String(regra[nome]) : marcador;
  });
}
