import { montarMemoria } from '../calculo/memoria/index.js';

/** Memória de cálculo padrão da operação, no formato do texto produzido pelo original. */
export function montarMemoriaDaOperacao({ tributo, tratamentoClassificacao, saida, dadosDaMemoria, data, dados }) {
  return montarMemoria({
    tributo,
    vinculo: tratamentoClassificacao,
    resultado: { saida, dadosDaMemoria },
    data,
    dados,
  });
}
