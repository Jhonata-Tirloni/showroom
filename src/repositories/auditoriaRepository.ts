import crypto from "node:crypto";
import type { Db } from "@/lib/db";

export interface RegistroAuditoria {
  usuarioId: string | null;
  acao: string;
  alvo?: string;
  detalhes?: Record<string, unknown>;
}

export function criarAuditoriaRepository(db: Db) {
  return {
    async registrar(r: RegistroAuditoria): Promise<void> {
      await db
        .insertInto("auditoria")
        .values({
          id: crypto.randomUUID(),
          usuario_id: r.usuarioId,
          acao: r.acao,
          alvo: r.alvo ?? null,
          detalhes: r.detalhes ? JSON.stringify(r.detalhes) : null,
          criado_em: new Date().toISOString(),
        })
        .execute();
    },
  };
}

export type AuditoriaRepository = ReturnType<typeof criarAuditoriaRepository>;
