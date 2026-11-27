import { criarConsultasDeAliquotas } from './consulta-aliquotas.js';
import { criarConsultasDeClassificacao } from './consulta-classificacao.js';
import { criarConsultasDeCodigos } from './consulta-codigos.js';
import { criarConsultasDeDadosAbertos } from './consulta-dados-abertos.js';

/**
 * Repositório de consulta: uma função por consulta do cálculo e dos dados abertos, todas puras
 * em relação aos dados carregados e à data de referência (`yyyy-MM-dd`).
 *
 * @param {import('./carregador.js').Dados} dados
 */
export function criarRepositorio(dados) {
  return Object.freeze({
    ...criarConsultasDeAliquotas(dados),
    ...criarConsultasDeClassificacao(dados),
    ...criarConsultasDeCodigos(dados),
    ...criarConsultasDeDadosAbertos(dados),
    resolverAliquotasGerais: (local) => dados.aliquotas?.resolver(local) ?? null,
    resolverImpostoSeletivoAutomatico: (item) => dados.impostoSeletivo?.resolver(item) ?? null,
    resolverAliquotaFixa: (codigoClassificacao, componente, local) =>
      dados.aliquotaFixa?.ehAliquotaFixa(codigoClassificacao)
        ? dados.aliquotaFixa.resolver(codigoClassificacao, componente, dados.aliquotas?.referencias(local) ?? null)
        : null,
    combustivel: (codigo) => dados.monofasia?.combustivel(codigo) ?? null,
    codigosDeCombustivel: () => dados.monofasia?.codigos() ?? [],
    resolverCbsAdRemDoCombustivel: (codigo, data) => dados.monofasia?.cbsAdRem(codigo, data) ?? null,
    regraDoIbsSobreOValorDoCombustivel: (data) => dados.monofasia?.ibsSobreOValor(data) ?? null,
    periodoDoIbsSobreOValorDoCombustivel: () => dados.monofasia?.periodoDoIbsSobreOValor() ?? null,
  });
}
