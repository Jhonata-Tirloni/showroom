import { describe, expect, it } from "vitest";
import { criarSqliteArmazenamento } from "@/storage/sqliteArmazenamento";
import { criarDbTeste } from "../helpers/db";

describe("sqliteArmazenamento", () => {
  it("salva e lê o mesmo conteúdo binário", async () => {
    const arm = criarSqliteArmazenamento(await criarDbTeste());
    const chave = await arm.salvar(Buffer.from("<h1>olá</h1>"));
    expect((await arm.ler(chave))?.toString("utf8")).toBe("<h1>olá</h1>");
  });

  it("gera chaves distintas para cada gravação", async () => {
    const arm = criarSqliteArmazenamento(await criarDbTeste());
    const a = await arm.salvar(Buffer.from("x"));
    const b = await arm.salvar(Buffer.from("x"));
    expect(a).not.toBe(b);
  });

  it("retorna null para chave inexistente", async () => {
    const arm = criarSqliteArmazenamento(await criarDbTeste());
    expect(await arm.ler("nao-existe")).toBeNull();
  });

  it("remove várias chaves e ignora lista vazia", async () => {
    const arm = criarSqliteArmazenamento(await criarDbTeste());
    const a = await arm.salvar(Buffer.from("a"));
    const b = await arm.salvar(Buffer.from("b"));
    await arm.remover([]);
    await arm.remover([a, b]);
    expect(await arm.ler(a)).toBeNull();
    expect(await arm.ler(b)).toBeNull();
  });
});
