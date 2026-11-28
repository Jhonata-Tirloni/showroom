import type { Tag, Visibilidade } from "./arquivo";
import type { Papel } from "./usuario";

/** Tipos das tabelas para o Kysely. Booleanos são 0/1 para portabilidade SQLite/PostgreSQL. */
export interface TabelaUsuarios {
  id: string;
  nome: string;
  email: string;
  senha_hash: string;
  papel: Papel;
  ativo: number;
  criado_em: string;
}

export interface TabelaAuditoria {
  id: string;
  usuario_id: string | null;
  acao: string;
  alvo: string | null;
  detalhes: string | null;
  criado_em: string;
}

export interface TabelaArquivos {
  id: string;
  titulo: string;
  descricao: string | null;
  tag: Tag;
  visibilidade: Visibilidade;
  dono_id: string;
  versao_atual: number;
  criado_em: string;
  atualizado_em: string;
  excluido_em: string | null;
}

export interface TabelaVersoesArquivo {
  id: string;
  arquivo_id: string;
  numero: number;
  conteudo_ref: string;
  nome_original: string;
  tamanho: number;
  hash_sha256: string;
  enviado_por: string | null;
  criado_em: string;
}

export interface TabelaPermissoesArquivo {
  arquivo_id: string;
  usuario_id: string;
}

/** Conteúdo dos arquivos quando o armazenamento é o próprio SQLite. */
export interface TabelaConteudos {
  chave: string;
  dados: Buffer;
  criado_em: string;
}

export interface BancoDados {
  usuarios: TabelaUsuarios;
  auditoria: TabelaAuditoria;
  arquivos: TabelaArquivos;
  versoes_arquivo: TabelaVersoesArquivo;
  permissoes_arquivo: TabelaPermissoesArquivo;
  conteudos: TabelaConteudos;
}
