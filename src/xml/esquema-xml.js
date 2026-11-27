/*
 * Grupos de tributação em XML por documento, como as classes de leiaute do original: cada tipo
 * lista os elementos na ordem do leiaute. Um elemento com tipo é um subgrupo; sem tipo, é um valor.
 * O nome do elemento é também o nome do campo correspondente no resultado do cálculo (ROC), que
 * é como o original faz a correspondência.
 */

const valor = (nome) => ({ nome });
const grupo = (nome, tipo) => ({ nome, tipo });
const valores = (...nomes) => nomes.map(valor);

const TRed = valores('pRedAliq', 'pAliqEfet');
const TDif = valores('pDif', 'vDif');
const TDevTrib = valores('vDevTrib');
const grupoDoTributo = (aliquota, valorDoTributo) => [
  valor(aliquota),
  grupo('gDif', TDif),
  grupo('gDevTrib', TDevTrib),
  grupo('gRed', TRed),
  valor(valorDoTributo),
];

const TTribRegular = valores(
  'CSTReg', 'cClassTribReg', 'pAliqEfetRegIBSUF', 'vTribRegIBSUF', 'pAliqEfetRegIBSMun', 'vTribRegIBSMun',
  'pAliqEfetRegCBS', 'vTribRegCBS',
);
const TTribCompraGov = valores('pAliqIBSUF', 'vTribIBSUF', 'pAliqIBSMun', 'vTribIBSMun', 'pAliqCBS', 'vTribCBS');

const TCIBS = [
  valor('vBC'),
  grupo('gIBSUF', grupoDoTributo('pIBSUF', 'vIBSUF')),
  grupo('gIBSMun', grupoDoTributo('pIBSMun', 'vIBSMun')),
  valor('vIBS'),
  grupo('gCBS', grupoDoTributo('pCBS', 'vCBS')),
  grupo('gTribRegular', TTribRegular),
  grupo('gTribCompraGov', TTribCompraGov),
];

const TMonofasia = [
  grupo('gMonoPadrao', valores('qBCMono', 'adRemIBS', 'adRemCBS', 'vIBSMono', 'vCBSMono')),
  grupo('gMonoReten', valores('qBCMonoReten', 'adRemIBSReten', 'vIBSMonoReten', 'adRemCBSReten', 'vCBSMonoReten')),
  grupo('gMonoRet', valores('qBCMonoRet', 'adRemIBSRet', 'vIBSMonoRet', 'adRemCBSRet', 'vCBSMonoRet')),
  grupo('gMonoDif', valores('pDifIBS', 'vIBSMonoDif', 'pDifCBS', 'vCBSMonoDif')),
  valor('vTotIBSMonoItem'),
  valor('vTotCBSMonoItem'),
];

const TEstornoCred = valores('vIBSEstCred', 'vCBSEstCred');
const TCredPres = valores('pCredPres', 'vCredPres', 'vCredPresCondSus');

const inicioDoItem = [valor('CST'), valor('cClassTrib'), valor('indDoacao'), grupo('gIBSCBS', TCIBS)];

const TTribNFe = [
  ...inicioDoItem,
  grupo('gIBSCBSMono', TMonofasia),
  grupo('gTransfCred', valores('vIBS', 'vCBS')),
  grupo('gAjusteCompet', valores('competApur', 'vIBS', 'vCBS')),
  grupo('gEstornoCred', TEstornoCred),
  grupo('gCredPresOper', [valor('vBCCredPres'), valor('cCredPres'), grupo('gIBSCredPres', TCredPres), grupo('gCBSCredPres', TCredPres)]),
  grupo('gCredPresIBSZFM', valores('competApur', 'tpCredPresIBSZFM', 'vCredPresIBSZFM')),
];
const TTribNFCe = [...inicioDoItem, grupo('gIBSCBSMono', TMonofasia)];
const TTribSemMonofasia = [...inicioDoItem, grupo('gEstornoCred', TEstornoCred)];

const TIS = valores('CSTIS', 'cClassTribIS', 'vBCIS', 'pIS', 'pISEspec', 'uTrib', 'qTrib', 'vIS');

const totalDaUf = valores('vDif', 'vDevTrib', 'vIBSUF');
const totalDoMunicipio = valores('vDif', 'vDevTrib', 'vIBSMun');

const TIBSCBSMonoTot = [
  valor('vBCIBSCBS'),
  grupo('gIBS', [grupo('gIBSUF', totalDaUf), grupo('gIBSMun', totalDoMunicipio), ...valores('vIBS', 'vCredPres', 'vCredPresCondSus')]),
  grupo('gCBS', valores('vDif', 'vDevTrib', 'vCBS', 'vCredPres', 'vCredPresCondSus')),
  grupo('gMono', valores('vIBSMono', 'vCBSMono', 'vIBSMonoReten', 'vCBSMonoReten', 'vIBSMonoRet', 'vCBSMonoRet')),
  grupo('gEstornoCred', TEstornoCred),
];

const TIBSCBSTot = [
  valor('vBCIBSCBS'),
  grupo('gIBS', [grupo('gIBSUF', totalDaUf), grupo('gIBSMun', totalDoMunicipio), valor('vIBS')]),
  grupo('gCBS', valores('vDif', 'vDevTrib', 'vCBS')),
  grupo('gEstornoCred', TEstornoCred),
];

/** Imposto do item na NF-e e na NFC-e e totais desses documentos. */
const impostoComIs = (tributacao) => [grupo('IS', TIS), grupo('IBSCBS', tributacao)];
const totalComIs = [grupo('ISTot', valores('vIS')), grupo('IBSCBSTot', TIBSCBSMonoTot)];

/**
 * Documentos de geração. `compraGovernamental` indica se o grupo `ide/gCompraGov` é emitido e
 * com quais elementos; `itens` diz como os objetos do ROC viram itens.
 */
export const DOCUMENTOS = Object.freeze({
  nfe: {
    raiz: 'infNFe', namespace: 'http://www.portalfiscal.inf.br/nfe',
    compraGovernamental: ['tpEnteGov', 'pRedutor', 'tpOperGov'],
    itens: { forma: 'varios', atributo: 'nItem', imposto: impostoComIs(TTribNFe) },
    total: totalComIs,
  },
  nfce: {
    raiz: 'infNFe', namespace: 'http://www.portalfiscal.inf.br/nfe',
    compraGovernamental: null,
    itens: { forma: 'varios', atributo: 'nItem', imposto: impostoComIs(TTribNFCe) },
    total: totalComIs,
  },
  cte: {
    raiz: 'infCte', namespace: 'http://www.portalfiscal.inf.br/cte',
    compraGovernamental: ['tpEnteGov', 'pRedutor', 'tpOperGov', 'refDFeAnt'],
    itens: { forma: 'unico', tributacao: TTribSemMonofasia },
    total: null,
  },
  'cte-simplificado': {
    raiz: 'infCte', namespace: 'http://www.portalfiscal.inf.br/cte',
    compraGovernamental: ['tpEnteGov', 'pRedutor', 'tpOperGov', 'refDFeAnt'],
    itens: { forma: 'unico', tributacao: TTribSemMonofasia },
    total: null,
  },
  bpe: {
    raiz: 'infBPe', namespace: 'http://www.portalfiscal.inf.br/bpe',
    compraGovernamental: ['tpEnteGov', 'pRedutor', 'tpOperGov', 'refDFeAnt'],
    itens: { forma: 'unico', tributacao: TTribSemMonofasia },
    total: null,
  },
  'bpe-tm': {
    raiz: 'infBPe', namespace: 'http://www.portalfiscal.inf.br/bpe',
    compraGovernamental: ['tpEnteGov', 'pRedutor', 'tpOperGov', 'refDFeAnt'],
    itens: { forma: 'viagem', tributacao: TTribSemMonofasia },
    total: [grupo('IBSCBSTot', TIBSCBSTot)],
  },
  nf3e: {
    raiz: 'infNF3e', namespace: 'http://www.portalfiscal.inf.br/nf3e',
    compraGovernamental: ['tpEnteGov', 'pRedutor', 'tpOperGov', 'refDFeAnt'],
    itens: { forma: 'nf3e', tributacao: TTribSemMonofasia },
    total: [grupo('IBSCBSTot', TIBSCBSTot)],
  },
});

/** Documentos que o original lista: todos validam, e só a NFS-e não é gerada. */
export const TIPOS_DE_DOCUMENTO = Object.freeze([
  { mnemonico: 'nfe', nome: 'NFe', versaoNotaTecnica: 'v1.36', geracao: true },
  { mnemonico: 'nfce', nome: 'NFCe', versaoNotaTecnica: 'v1.36', geracao: true },
  { mnemonico: 'nfse', nome: 'NFSe', versaoNotaTecnica: 'v1.01.03 - NT004', geracao: false },
  { mnemonico: 'cte', nome: 'CTe', versaoNotaTecnica: 'v1.14a', geracao: true },
  { mnemonico: 'cte-simplificado', nome: 'CTe Simplificado', versaoNotaTecnica: 'v1.14a', geracao: true },
  { mnemonico: 'bpe', nome: 'BPe', versaoNotaTecnica: 'v1.14a', geracao: true },
  { mnemonico: 'bpe-tm', nome: 'BPeTM', versaoNotaTecnica: 'v1.14a', geracao: true },
  { mnemonico: 'nf3e', nome: 'NF3E', versaoNotaTecnica: 'v1.14a', geracao: true },
]);
