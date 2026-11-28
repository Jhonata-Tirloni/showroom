import { sql, type Kysely } from "kysely";
import type { Migration } from "kysely/migration";

/** `tipoBinario`: "blob" no SQLite, "bytea" no PostgreSQL. */
export function criarMigracao002(tipoBinario: "blob" | "bytea"): Migration {
  return {
    async up(db: Kysely<unknown>): Promise<void> {
      await db.schema
        .createTable("arquivos")
        .addColumn("id", "text", (c) => c.primaryKey())
        .addColumn("titulo", "text", (c) => c.notNull())
        .addColumn("descricao", "text")
        .addColumn("tag", "text", (c) => c.notNull().check(sql`tag in ('Dados', 'Simuladores', 'Descritivos', 'Outros')`))
        .addColumn("visibilidade", "text", (c) => c.notNull().check(sql`visibilidade in ('publico', 'privado')`))
        .addColumn("dono_id", "text", (c) => c.notNull().references("usuarios.id"))
        .addColumn("versao_atual", "integer", (c) => c.notNull())
        .addColumn("criado_em", "text", (c) => c.notNull())
        .addColumn("atualizado_em", "text", (c) => c.notNull())
        .addColumn("excluido_em", "text")
        .execute();
      await db.schema.createIndex("idx_arquivos_tag").on("arquivos").column("tag").execute();
      await db.schema.createIndex("idx_arquivos_dono").on("arquivos").column("dono_id").execute();
      await db.schema.createIndex("idx_arquivos_atualizado").on("arquivos").column("atualizado_em").execute();

      await db.schema
        .createTable("versoes_arquivo")
        .addColumn("id", "text", (c) => c.primaryKey())
        .addColumn("arquivo_id", "text", (c) => c.notNull().references("arquivos.id").onDelete("cascade"))
        .addColumn("numero", "integer", (c) => c.notNull())
        .addColumn("conteudo_ref", "text", (c) => c.notNull())
        .addColumn("nome_original", "text", (c) => c.notNull())
        .addColumn("tamanho", "integer", (c) => c.notNull())
        .addColumn("hash_sha256", "text", (c) => c.notNull())
        .addColumn("enviado_por", "text", (c) => c.references("usuarios.id").onDelete("set null"))
        .addColumn("criado_em", "text", (c) => c.notNull())
        .addUniqueConstraint("uq_versao_numero", ["arquivo_id", "numero"])
        .execute();

      await db.schema
        .createTable("permissoes_arquivo")
        .addColumn("arquivo_id", "text", (c) => c.notNull().references("arquivos.id").onDelete("cascade"))
        .addColumn("usuario_id", "text", (c) => c.notNull().references("usuarios.id").onDelete("cascade"))
        .addPrimaryKeyConstraint("pk_permissoes_arquivo", ["arquivo_id", "usuario_id"])
        .execute();
      await db.schema.createIndex("idx_permissoes_usuario").on("permissoes_arquivo").column("usuario_id").execute();

      await db.schema
        .createTable("conteudos")
        .addColumn("chave", "text", (c) => c.primaryKey())
        .addColumn("dados", tipoBinario, (c) => c.notNull())
        .addColumn("criado_em", "text", (c) => c.notNull())
        .execute();
    },

    async down(db: Kysely<unknown>): Promise<void> {
      for (const t of ["conteudos", "permissoes_arquivo", "versoes_arquivo", "arquivos"]) await db.schema.dropTable(t).execute();
    },
  };
}
