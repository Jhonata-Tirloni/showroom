import crypto from "node:crypto";
import pg from "pg";
import { inject } from "vitest";
import type { ConfigApp } from "@/lib/config";

/** Cria um banco PostgreSQL novo e vazio e devolve a URL de conexão. */
export async function criarBancoPostgres(): Promise<string> {
  const base = inject("pgUrlBase");
  const nome = `t_${crypto.randomUUID().replace(/-/g, "")}`;
  const cliente = new pg.Client({ connectionString: `${base}/postgres` });
  await cliente.connect();
  await cliente.query(`create database ${nome}`);
  await cliente.end();
  return `${base}/${nome}`;
}

export async function configPostgres(arquivos: ConfigApp["arquivos"] = { provedor: "banco" }): Promise<ConfigApp> {
  return { dados: { provedor: "postgres", url: await criarBancoPostgres() }, arquivos };
}

export function configMongo(): Extract<ConfigApp["arquivos"], { provedor: "mongodb" }> {
  return { provedor: "mongodb", url: inject("mongoUrl"), banco: `t_${crypto.randomUUID().slice(0, 8)}` };
}
