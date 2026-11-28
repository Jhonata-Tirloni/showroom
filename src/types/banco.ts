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

export interface BancoDados {
  usuarios: TabelaUsuarios;
  auditoria: TabelaAuditoria;
}
