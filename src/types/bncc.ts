export interface Habilidade {
  codigo: string;
  descricao: string;
}

export interface ObjetoDeConhecimento {
  nome: string;
  habilidades: Habilidade[];
}

export interface UnidadeTematica {
  nome: string;
  objetos_de_conhecimento: ObjetoDeConhecimento[];
}

export interface Ano {
  ano: string;
  unidades_tematicas: UnidadeTematica[];
}

export interface BnccMatematica {
  disciplina: string;
  etapa: string;
  anos: Ano[];
}
