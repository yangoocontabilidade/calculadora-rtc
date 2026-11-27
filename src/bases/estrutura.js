import { REGRAS } from '../validacao/index.js';
import { CAMPOS_DOS_COMPONENTES } from './elementos.js';
import { CAMPOS_CBS_IBS_MERCADORIAS, CAMPOS_IS_MERCADORIAS, CAMPOS_NFSE } from './entrada.js';

/*
 * Regras de estrutura das entradas de base de cálculo, transcritas das anotações de validação
 * dos modelos de entrada do original, na ordem de declaração.
 */

const { notNull, notBlank, positive, positiveOrZero } = REGRAS;

const naoNegativos = (campos) => campos.map((campo) => ({ campo, regras: [positiveOrZero] }));
const anoObrigatorioPositivo = { campo: 'anoFatoGerador', regras: [notNull, positive] };

export const MODELOS_DAS_BASES = Object.freeze({
  BaseCalculoISMercadoriasInput: [anoObrigatorioPositivo, ...naoNegativos(CAMPOS_IS_MERCADORIAS)],
  BaseCalculoCibsInput: [anoObrigatorioPositivo, ...naoNegativos(CAMPOS_CBS_IBS_MERCADORIAS)],
  NfseBaseCalculoInput: [
    anoObrigatorioPositivo,
    { campo: 'valorServico', regras: [notNull, positive] },
    ...naoNegativos(CAMPOS_NFSE),
  ],
  BaseCalculoUnificadaInput: [
    { campo: 'anoFatoGerador', regras: [notNull] },
    { campo: 'tipoDocumento', regras: [notNull] },
    { campo: 'natureza', regras: [notNull] },
    { campo: 'componentes', regras: [], tipo: 'ComponentesBaseCalculoInput' },
  ],
  ComponentesBaseCalculoInput: naoNegativos(CAMPOS_DOS_COMPONENTES),
  BaseCalculoUnificadaNfseInput: [
    { campo: 'anoFatoGerador', regras: [notNull] },
    { campo: 'opSimpNac', regras: [notNull] },
    { campo: 'situacao', regras: [notNull] },
    { campo: 'vServ', regras: [] },
    { campo: 'vDescIncond', regras: [] },
    { campo: 'vISSQN', regras: [] },
    { campo: 'vPIS', regras: [] },
    { campo: 'vCOFINS', regras: [] },
    { campo: 'regApIBSCBSSN', regras: [] },
    { campo: 'documentos', regras: [], lista: 'DocumentoAjusteNfseInput' },
    { campo: 'locacao', regras: [], tipo: 'LocacaoNfseInput' },
  ],
  DocumentoAjusteNfseInput: [
    { campo: 'tpAjusteBC', regras: [notBlank] },
    { campo: 'vAjusteAplic', regras: [notNull, positiveOrZero] },
    { campo: 'xTpAjusteBC', regras: [] },
  ],
  LocacaoNfseInput: [
    { campo: 'pCopropriedade', regras: [notNull, positiveOrZero] },
    { campo: 'vTotOper', regras: [notNull, positiveOrZero] },
    { campo: 'vDescIncondTot', regras: [notNull, positiveOrZero] },
    { campo: 'somaAjustesLocImoveis', regras: [notNull, positiveOrZero] },
  ],
});
