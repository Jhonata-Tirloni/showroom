import { criarDb, migrarParaUltima, type Db } from "@/lib/db";

export async function criarDbTeste(): Promise<Db> {
  const db = criarDb({ dados: { provedor: "sqlite", caminho: ":memory:" } });
  await migrarParaUltima(db);
  return db;
}
