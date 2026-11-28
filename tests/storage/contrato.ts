import { expect, it } from "vitest";
import type { ArmazenamentoArquivos } from "@/storage/armazenamento";

/** Comportamento que todo armazenamento de arquivos deve cumprir (SQLite/PostgreSQL e MongoDB). */
export function testarContratoArmazenamento(criar: () => Promise<ArmazenamentoArquivos>): void {
  it("salva e lê o mesmo conteúdo binário", async () => {
    const arm = await criar();
    const chave = await arm.salvar(Buffer.from("<h1>olá</h1>"));
    expect((await arm.ler(chave))?.toString("utf8")).toBe("<h1>olá</h1>");
  });

  it("preserva bytes arbitrários", async () => {
    const arm = await criar();
    const bytes = Buffer.from([0, 255, 1, 254, 10, 13]);
    expect(await arm.ler(await arm.salvar(bytes))).toEqual(bytes);
  });

  it("gera chaves distintas para cada gravação", async () => {
    const arm = await criar();
    expect(await arm.salvar(Buffer.from("x"))).not.toBe(await arm.salvar(Buffer.from("x")));
  });

  it("retorna null para chave inexistente ou malformada", async () => {
    const arm = await criar();
    expect(await arm.ler("nao-existe")).toBeNull();
    expect(await arm.ler("0123456789abcdef01234567")).toBeNull();
  });

  it("remove várias chaves, ignorando lista vazia e chaves inexistentes", async () => {
    const arm = await criar();
    const a = await arm.salvar(Buffer.from("a"));
    const b = await arm.salvar(Buffer.from("b"));
    await arm.remover([]);
    await arm.remover([a, b, "nao-existe"]);
    expect(await arm.ler(a)).toBeNull();
    expect(await arm.ler(b)).toBeNull();
  });
}
