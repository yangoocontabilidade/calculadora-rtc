export { TRIBUTOS, tributoPorCodigo } from './tributos.js';
export { obterAliquotaNominal, valorImpostoSeletivoInformado } from './modelo-do-item.js';
export {
  VARIAVEIS,
  VOCABULARIO,
  ESTAGIOS_CBS_IBS,
  ESTAGIOS_IMPOSTO_SELETIVO,
  montarMapaDoEstagio,
  avaliarNoEstagio,
  expressaoPreenchida,
} from './vocabulario-e-estagios.js';
export {
  TIPOS_DE_ALIQUOTA,
  CONSTANTES_DA_MONOFASIA,
  obterTipoDeAliquota,
  selecionarAliquota,
} from './tipos-de-aliquota.js';
export { calcularCbsIbs, deduzirDiferimento } from './calculo-tributo.js';
export { calcularImpostoSeletivo, valorImpostoSeletivo } from './calculo-imposto-seletivo.js';
