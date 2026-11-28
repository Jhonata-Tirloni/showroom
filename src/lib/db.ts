import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { Kysely, SqliteDialect } from "kysely";
import { Migrator, type Migration } from "kysely/migration";
import type { BancoDados } from "@/types/banco";
import { lerConfig, type ConfigApp } from "./config";
import { migracao001 } from "./migracoes/001_inicial";
import { migracao002 } from "./migracoes/002_arquivos";

export type Db = Kysely<BancoDados>;

/** Lista ordenada de migrações. Nomes com prefixo numérico garantem a ordem. */
const MIGRACOES: Record<string, Migration> = {
  "001_inicial": migracao001,
  "002_arquivos": migracao002,
};

export function criarDb(config: Pick<ConfigApp, "dados">): Db {
  const { caminho } = config.dados;
  if (caminho !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(caminho)), { recursive: true });
  const sqlite = new Database(caminho);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return new Kysely<BancoDados>({ dialect: new SqliteDialect({ database: sqlite }) });
}

export async function migrarParaUltima(db: Db): Promise<void> {
  const migrator = new Migrator({
    db,
    provider: { getMigrations: async () => MIGRACOES },
  });
  const { error } = await migrator.migrateToLatest();
  if (error) throw error;
}

// Singleton por processo. Guardado em globalThis para sobreviver ao hot-reload do Next em dev.
const globalDb = globalThis as unknown as { __showroomDb?: Promise<Db> };

/** Conexão pronta para uso (migrada). Use nas actions/rotas. */
export function obterDb(): Promise<Db> {
  globalDb.__showroomDb ??= (async () => {
    const db = criarDb(lerConfig());
    await migrarParaUltima(db);
    return db;
  })();
  return globalDb.__showroomDb;
}
