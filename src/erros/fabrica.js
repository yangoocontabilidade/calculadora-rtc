import { buscarEntrada } from './catalogo.js';
import { ErroDominio } from './erro-dominio.js';
import { montarMensagem, nomesDosParametros } from './mensagem.js';

function entradaObrigatoria(nomeDaExcecao) {
  const entrada = buscarEntrada(nomeDaExcecao);
  if (entrada === undefined) throw new RangeError(`Exceção fora do catálogo: ${nomeDaExcecao}`);
  return entrada;
}

function modeloDaMensagem(entrada, variante) {
  if (variante === undefined) return entrada.mensagem;
  const modelo = entrada.variantes[variante];
  if (modelo === undefined) {
    throw new RangeError(`Variante inexistente para ${entrada.excecao}: ${variante}`);
  }
  return modelo;
}

/**
 * Nomes dos parâmetros que a mensagem de uma exceção exige.
 * @param {string} nomeDaExcecao
 * @param {string} [variante]
 * @returns {string[]}
 */
export function parametrosExigidos(nomeDaExcecao, variante) {
  return nomesDosParametros(modeloDaMensagem(entradaObrigatoria(nomeDaExcecao), variante));
}

/**
 * Cria o erro de domínio equivalente a uma exceção do sistema oficial, com a mensagem montada
 * como o original a monta.
 * @param {string} nomeDaExcecao Nome exato da classe, como em `ENTRADAS`.
 * @param {Record<string, unknown>} [parametros] Valores dos parâmetros nomeados da mensagem.
 * @param {{ variante?: string }} [opcoes] Variante da mensagem, para classes com mais de um construtor.
 * @returns {ErroDominio} para exceção cuja mensagem o original não consegue montar, o erro da montagem
 */
export function criarErro(nomeDaExcecao, parametros = {}, { variante } = {}) {
  const entrada = entradaObrigatoria(nomeDaExcecao);
  if (entrada.falhaNaMontagem !== undefined) return new ErroDominio(entrada.falhaNaMontagem);
  const mensagem = montarMensagem(modeloDaMensagem(entrada, variante), parametros);
  return new ErroDominio({ excecao: nomeDaExcecao, mensagem, parametros: { ...parametros }, variante });
}
