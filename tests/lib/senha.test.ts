import { describe, expect, it } from "vitest";
import { gerarHashSenha, verificarSenha } from "@/lib/senha";

describe("senha", () => {
  it("não armazena a senha em texto puro", async () => {
    const hash = await gerarHashSenha("minhaSenha123");
    expect(hash).not.toContain("minhaSenha123");
  });

  it("verifica a senha correta e rejeita a incorreta", async () => {
    const hash = await gerarHashSenha("minhaSenha123");
    expect(await verificarSenha("minhaSenha123", hash)).toBe(true);
    expect(await verificarSenha("errada", hash)).toBe(false);
  });
});
