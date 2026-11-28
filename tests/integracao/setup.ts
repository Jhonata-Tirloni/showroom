import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { MongoMemoryServer } from "mongodb-memory-server";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    pgUrlBase: string;
    mongoUrl: string;
  }
}

/** Sobe PostgreSQL e MongoDB reais (binários locais, sem Docker) uma vez para a suíte de integração. */
export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "showroom-pg-"));
  const porta = 55000 + Math.floor(Math.random() * 1000);
  const pg = new EmbeddedPostgres({ databaseDir: dir, user: "showroom", password: "senha-teste", port: porta, persistent: false, onLog: () => {} });
  await pg.initialise();
  await pg.start();
  const mongo = await MongoMemoryServer.create();

  project.provide("pgUrlBase", `postgres://showroom:senha-teste@127.0.0.1:${porta}`);
  project.provide("mongoUrl", mongo.getUri());

  return async () => {
    await mongo.stop();
    await pg.stop();
    fs.rmSync(dir, { recursive: true, force: true });
  };
}
