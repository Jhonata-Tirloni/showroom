import { describe, expect, it } from "vitest";
import { sql } from "kysely";
import { migrarParaUltima } from "@/lib/db";
import { criarDbTeste } from "../helpers/db";

async function tabelas(db: Awaited<ReturnType<typeof criarDbTeste>>): Promise<string[]> {
  const r = await sql<{ name: string }>`select name from sqlite_master where type = 'table'`.execute(db);
  return r.rows.map((l) => l.name);
}

describe("db", () => {
  it("cria as tabelas de usuários e auditoria ao migrar", async () => {
    const db = await criarDbTeste();
    expect(await tabelas(db)).toEqual(expect.arrayContaining(["usuarios", "auditoria"]));
  });

  it("migrar novamente é idempotente", async () => {
    const db = await criarDbTeste();
    await expect(migrarParaUltima(db)).resolves.toBeUndefined();
  });

  it("habilita chaves estrangeiras no SQLite", async () => {
    const db = await criarDbTeste();
    const r = await sql<{ foreign_keys: number }>`pragma foreign_keys`.execute(db);
    expect(r.rows[0]?.foreign_keys).toBe(1);
  });

  it("impede e-mails duplicados no nível do banco", async () => {
    const db = await criarDbTeste();
    const base = { nome: "A", email: "a@x.com", senha_hash: "h", papel: "usuario" as const, ativo: 1, criado_em: "2026-01-01" };
    await db.insertInto("usuarios").values({ ...base, id: "1" }).execute();
    await expect(db.insertInto("usuarios").values({ ...base, id: "2" }).execute()).rejects.toThrow();
  });
});
