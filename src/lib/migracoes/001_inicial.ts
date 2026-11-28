import { sql, type Kysely } from "kysely";
import type { Migration } from "kysely/migration";

export const migracao001: Migration = {
  async up(db: Kysely<unknown>): Promise<void> {
    await db.schema
      .createTable("usuarios")
      .addColumn("id", "text", (c) => c.primaryKey())
      .addColumn("nome", "text", (c) => c.notNull())
      .addColumn("email", "text", (c) => c.notNull().unique())
      .addColumn("senha_hash", "text", (c) => c.notNull())
      .addColumn("papel", "text", (c) => c.notNull().check(sql`papel in ('admin', 'usuario')`))
      .addColumn("ativo", "integer", (c) => c.notNull().defaultTo(1))
      .addColumn("criado_em", "text", (c) => c.notNull())
      .execute();

    await db.schema
      .createTable("auditoria")
      .addColumn("id", "text", (c) => c.primaryKey())
      .addColumn("usuario_id", "text", (c) => c.references("usuarios.id").onDelete("set null"))
      .addColumn("acao", "text", (c) => c.notNull())
      .addColumn("alvo", "text")
      .addColumn("detalhes", "text")
      .addColumn("criado_em", "text", (c) => c.notNull())
      .execute();

    await db.schema.createIndex("idx_auditoria_criado_em").on("auditoria").column("criado_em").execute();
  },

  async down(db: Kysely<unknown>): Promise<void> {
    await db.schema.dropTable("auditoria").execute();
    await db.schema.dropTable("usuarios").execute();
  },
};
