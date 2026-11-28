import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { Kysely, PostgresDialect, SqliteDialect } from "kysely";
import { Migrator } from "kysely/migration";
import pg from "pg";
import type { BancoDados } from "@/types/banco";
import type { ConfigApp } from "./config";
import { obterMigracoes, type ProvedorDados } from "./migracoes";

export type Db = Kysely<BancoDados>;

export function criarDb(config: Pick<ConfigApp, "dados">): Db {
  const dados = config.dados;
  if (dados.provedor === "postgres") {
    const pool = new pg.Pool({ connectionString: dados.url, max: 10, connectionTimeoutMillis: 5000 });
    return new Kysely<BancoDados>({ dialect: new PostgresDialect({ pool }) });
  }
  if (dados.caminho !== ":memory:") fs.mkdirSync(/*turbopackIgnore: true*/ path.dirname(path.resolve(dados.caminho)), { recursive: true });
  const sqlite = new Database(dados.caminho);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return new Kysely<BancoDados>({ dialect: new SqliteDialect({ database: sqlite }) });
}

export async function migrarParaUltima(db: Db, provedor: ProvedorDados = "sqlite"): Promise<void> {
  const migrator = new Migrator({ db, provider: { getMigrations: async () => obterMigracoes(provedor) } });
  const { error } = await migrator.migrateToLatest();
  if (error) throw error;
}
