import type { Migration } from "kysely/migration";
import { migracao001 } from "./001_inicial";
import { criarMigracao002 } from "./002_arquivos";

export type ProvedorDados = "sqlite" | "postgres";

/** Migrações em ordem (o prefixo numérico garante a ordem). Recebem o provedor para tipos específicos. */
export function obterMigracoes(provedor: ProvedorDados): Record<string, Migration> {
  return {
    "001_inicial": migracao001,
    "002_arquivos": criarMigracao002(provedor === "postgres" ? "bytea" : "blob"),
  };
}
