import { beforeEach, describe, expect, it } from "vitest";
import { criarLimitador } from "@/lib/limitador";
import { ErroNaoAutorizado } from "@/lib/erros";
import { criarLoginService, type LoginService } from "@/services/loginService";
import { criarUsuarioService } from "@/services/usuarioService";
import { criarDbTeste } from "../helpers/db";

describe("loginService", () => {
  let login: LoginService;

  beforeEach(async () => {
    const usuarios = criarUsuarioService(await criarDbTeste());
    await usuarios.instalar({ nome: "Admin", email: "admin@x.com", senha: "senhaAdmin1" });
    login = criarLoginService(usuarios, criarLimitador({ maxFalhas: 3, janelaMs: 15 * 60_000 }));
  });

  const tentar = (senha: string, ip = "1.1.1.1", email = "admin@x.com") => login.entrar({ email, senha, ip });

  it("autentica com credenciais corretas", async () => {
    await expect(tentar("senhaAdmin1")).resolves.toMatchObject({ email: "admin@x.com" });
  });

  it("após 3 falhas bloqueia mesmo com a senha correta, com mensagem em PT-BR", async () => {
    for (let i = 0; i < 3; i++) await expect(tentar("errada123")).rejects.toThrow(ErroNaoAutorizado);
    await expect(tentar("senhaAdmin1")).rejects.toThrow("Muitas tentativas de entrada. Tente novamente em 15 minuto(s).");
  });

  it("o bloqueio é por e-mail + IP (outro IP continua podendo entrar)", async () => {
    for (let i = 0; i < 3; i++) await tentar("errada123").catch(() => {});
    await expect(tentar("senhaAdmin1", "2.2.2.2")).resolves.toBeTruthy();
  });

  it("e-mail é normalizado na chave (maiúsculas não contornam o bloqueio)", async () => {
    for (let i = 0; i < 3; i++) await tentar("errada123", "1.1.1.1", i % 2 ? "ADMIN@x.com" : " admin@x.com").catch(() => {});
    await expect(tentar("senhaAdmin1")).rejects.toThrow(/Muitas tentativas/);
  });

  it("um login bem-sucedido zera o contador", async () => {
    await tentar("errada123").catch(() => {});
    await tentar("errada123").catch(() => {});
    await tentar("senhaAdmin1");
    await tentar("errada123").catch(() => {});
    await tentar("errada123").catch(() => {});
    await expect(tentar("senhaAdmin1")).resolves.toBeTruthy();
  });
});
