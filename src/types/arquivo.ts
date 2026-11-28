export const TAGS = ["Dados", "Simuladores", "Descritivos", "Outros"] as const;
export type Tag = (typeof TAGS)[number];

export const VISIBILIDADES = ["publico", "privado"] as const;
export type Visibilidade = (typeof VISIBILIDADES)[number];

export interface ArquivoEnviado {
  nome: string;
  tipo: string;
  conteudo: Buffer;
}

export interface DadosArquivo {
  titulo: string;
  descricao?: string | null;
  tag: Tag;
  visibilidade: Visibilidade;
  compartilhadoCom: string[];
}

export interface DadosEnvio extends DadosArquivo {
  arquivo: ArquivoEnviado;
}

export interface UsuarioResumo {
  id: string;
  nome: string;
  email: string;
}

export interface ResumoArquivo {
  id: string;
  titulo: string;
  descricao: string | null;
  tag: Tag;
  visibilidade: Visibilidade;
  versaoAtual: number;
  dono: { id: string; nome: string };
  criadoEm: string;
  atualizadoEm: string;
  excluidoEm: string | null;
}

export interface VersaoArquivo {
  numero: number;
  tamanho: number;
  hashSha256: string;
  nomeOriginal: string;
  enviadoPor: string;
  criadoEm: string;
}

export interface DetalheArquivo extends ResumoArquivo {
  versoes: VersaoArquivo[];
  compartilhadoCom: UsuarioResumo[];
  podeEditar: boolean;
}

export interface FiltrosGaleria {
  tag?: Tag;
  busca?: string;
  escopo?: "todos" | "meus";
}

export interface FiltrosAdmin {
  situacao?: "ativos" | "excluidos" | "todos";
  tag?: Tag;
  busca?: string;
}
