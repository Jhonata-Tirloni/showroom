import { describe, expect, it } from "vitest";
import { esquemaCriarUsuario, esquemaLogin } from "@/validations/usuario";

describe("validações de usuário", () => {
  it("normaliza e-mail para minúsculas e remove espaços", () => {
    const r = esquemaCriarUsuario.parse({ nome: " Ana ", email: " ANA@Empresa.com ", senha: "12345678", papel: "usuario" });
    expect(r).toEqual({ nome: "Ana", email: "ana@empresa.com", senha: "12345678", papel: "usuario" });
  });

  it("exige senha com no mínimo 8 caracteres", () => {
    const r = esquemaCriarUsuario.safeParse({ nome: "Ana", email: "ana@x.com", senha: "1234567", papel: "usuario" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("A senha deve ter no mínimo 8 caracteres.");
  });

  it("rejeita e-mail inválido com mensagem em português", () => {
    const r = esquemaLogin.safeParse({ email: "nao-e-email", senha: "x" });
    expect(r.error?.issues[0]?.message).toBe("Informe um e-mail válido.");
  });

  it("rejeita papel desconhecido", () => {
    expect(esquemaCriarUsuario.safeParse({ nome: "A", email: "a@x.com", senha: "12345678", papel: "root" }).success).toBe(false);
  });
});
