export const PAPEIS = ["admin", "usuario"] as const;
export type Papel = (typeof PAPEIS)[number];

/** Usuário como exposto pela aplicação (nunca inclui o hash da senha). */
export interface Usuario {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  ativo: boolean;
  criadoEm: string;
}
