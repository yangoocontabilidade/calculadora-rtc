/**
 * Busca por igualdade exata do nome da classe, como o original. Subclasses não herdam entrada.
 * @param {string} nomeDaExcecao
 * @returns {Readonly<EntradaCatalogo>|undefined}
 */
export function buscarEntrada(nomeDaExcecao: string): Readonly<EntradaCatalogo> | undefined;
/** @param {string} codigo Código do catálogo, como `REG-001`. */
export function buscarEntradaPorCodigo(codigo: string): Readonly<{
    /**
     * Nome exato da classe de exceção do original.
     */
    excecao: string;
    /**
     * Superclasse que determina a situação HTTP.
     */
    superclasse: string;
    /**
     * Situação HTTP do modo normal.
     */
    status: any;
    /**
     * Código do catálogo de erros (REG, CAL), ou nulo quando não há.
     */
    codigo: any;
    /**
     * Campo padrão do ponteiro no modo de observabilidade.
     */
    campo: any;
    /**
     * Estado do item no modo de observabilidade.
     */
    estado: string;
    /**
     * Constante do tipo de problema no original.
     */
    tipoProblema?: string;
    /**
     * Título do tipo de problema.
     */
    titulo?: string;
    /**
     * Último segmento do identificador do tipo de problema.
     */
    caminho?: string;
    /**
     * Descrição publicada para o código.
     */
    descricao: any;
    /**
     * Modelo da mensagem, com parâmetros entre chaves.
     */
    mensagem: string;
    /**
     * Modelos alternativos, por nome da variante.
     */
    variantes: Readonly<{}>;
    /**
     * Falso quando a exceção nunca é lançada no original.
     */
    alcancavel: boolean;
    /**
     * Observação sobre o comportamento do original.
     */
    nota: string | null;
}>;
/**
 * Catálogo de erros do motor: uma entrada por classe concreta de exceção do sistema oficial.
 *
 * A chave é o nome exato da classe. O sistema oficial resolve código, título e tipo de problema
 * por igualdade de classe, sem considerar herança; já a situação HTTP segue a hierarquia, por isso
 * cada entrada registra a superclasse da qual ela herda a situação.
 *
 * Os modelos de mensagem usam parâmetros nomeados entre chaves, como `{ncm}`. Uma entrada pode ter
 * variantes, que correspondem aos construtores alternativos da classe original.
 */
/** Estados que o modo de observabilidade atribui a um item. */
export const ESTADO_ITEM: Readonly<{
    CALCULADO: "CALCULADO";
    CALCULO_SIMULADO: "CALCULO_SIMULADO";
    INCONSISTENCIA_ENTRADA: "INCONSISTENCIA_ENTRADA";
    FALHA_TECNICA: "FALHA_TECNICA";
    NAO_IMPLEMENTADO: "NAO_IMPLEMENTADO";
}>;
/** Código usado no modo de observabilidade para qualquer erro sem código próprio. */
export const CODIGO_ERRO_INTERNO: "CAL-999";
/** Tipo de problema de quem não tem entrada própria no sistema oficial. */
export const TIPO_PROBLEMA_PADRAO: Readonly<{
    tipoProblema: "ERRO_SISTEMA";
    titulo: "Erro de sistema não previsto";
    caminho: "erro-de-sistema-nao-previsto";
}>;
/** Tipo de problema da conversão de parâmetro de requisição, que não é erro de domínio. */
export const TIPO_PROBLEMA_PARAMETRO_INVALIDO: Readonly<{
    tipoProblema: "METHOD_ARGUMENT_TYPE_MISMATCH";
    titulo: "Tipo de argumento inválido";
    caminho: "tipo-argumento-invalido";
}>;
/**
 * Exceções abstratas do original. Não têm entrada própria: nenhuma instância dessas classes existe,
 * e a igualdade exata de classe faz com que um tipo de problema declarado para elas nunca seja usado.
 */
export const EXCECOES_ABSTRATAS: readonly {
    nome: string;
    status: number;
    nota: string;
}[];
/** Entradas do catálogo, na ordem de definição. */
export const ENTRADAS: readonly Readonly<{
    /**
     * Nome exato da classe de exceção do original.
     */
    excecao: string;
    /**
     * Superclasse que determina a situação HTTP.
     */
    superclasse: string;
    /**
     * Situação HTTP do modo normal.
     */
    status: any;
    /**
     * Código do catálogo de erros (REG, CAL), ou nulo quando não há.
     */
    codigo: any;
    /**
     * Campo padrão do ponteiro no modo de observabilidade.
     */
    campo: any;
    /**
     * Estado do item no modo de observabilidade.
     */
    estado: string;
    /**
     * Constante do tipo de problema no original.
     */
    tipoProblema?: string;
    /**
     * Título do tipo de problema.
     */
    titulo?: string;
    /**
     * Último segmento do identificador do tipo de problema.
     */
    caminho?: string;
    /**
     * Descrição publicada para o código.
     */
    descricao: any;
    /**
     * Modelo da mensagem, com parâmetros entre chaves.
     */
    mensagem: string;
    /**
     * Modelos alternativos, por nome da variante.
     */
    variantes: Readonly<{}>;
    /**
     * Falso quando a exceção nunca é lançada no original.
     */
    alcancavel: boolean;
    /**
     * Observação sobre o comportamento do original.
     */
    nota: string | null;
}>[];
/** Códigos VAL, associados ao nome simples da anotação de validação de campo. */
export const CODIGOS_VALIDACAO: readonly Readonly<{
    anotacao: string;
    codigo: string;
    titulo: string;
    descricao: string;
}>[];
export type EntradaCatalogo = {
    /**
     * Nome exato da classe de exceção do original.
     */
    excecao: string;
    /**
     * Superclasse que determina a situação HTTP.
     */
    superclasse: string;
    /**
     * Situação HTTP do modo normal.
     */
    status: number;
    /**
     * Código do catálogo de erros (REG, CAL), ou nulo quando não há.
     */
    codigo: string | null;
    /**
     * Campo padrão do ponteiro no modo de observabilidade.
     */
    campo: string | null;
    /**
     * Estado do item no modo de observabilidade.
     */
    estado: string;
    /**
     * Constante do tipo de problema no original.
     */
    tipoProblema: string;
    /**
     * Título do tipo de problema.
     */
    titulo: string;
    /**
     * Último segmento do identificador do tipo de problema.
     */
    caminho: string;
    /**
     * Descrição publicada para o código.
     */
    descricao: string | null;
    /**
     * Modelo da mensagem, com parâmetros entre chaves.
     */
    mensagem: string;
    /**
     * Modelos alternativos, por nome da variante.
     */
    variantes: Readonly<Record<string, string>>;
    /**
     * Falso quando a exceção nunca é lançada no original.
     */
    alcancavel: boolean;
    /**
     * Observação sobre o comportamento do original.
     */
    nota: string | null;
};
