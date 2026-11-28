import { describe, expect, it } from "vitest";
import { ErroConflito, ErroNaoAutorizado, ErroNaoEncontrado, ErroProibido, ErroValidacao, mensagemDeErro } from "@/lib/erros";

describe("erros", () => {
  it.each([
    [new ErroValidacao("campo inválido"), "VALIDACAO"],
    [new ErroNaoAutorizado(), "NAO_AUTORIZADO"],
    [new ErroProibido(), "PROIBIDO"],
    [new ErroNaoEncontrado(), "NAO_ENCONTRADO"],
    [new ErroConflito("já existe"), "CONFLITO"],
  ])("%s possui o código %s", (erro, codigo) => {
    expect(erro.codigo).toBe(codigo);
    expect(erro).toBeInstanceOf(Error);
  });

  it("possui mensagens padrão em português", () => {
    expect(new ErroNaoAutorizado().message).toBe("Você precisa entrar para continuar.");
    expect(new ErroProibido().message).toBe("Você não tem permissão para esta ação.");
    expect(new ErroNaoEncontrado().message).toBe("Registro não encontrado.");
  });

  it("mensagemDeErro expõe a mensagem de erros da aplicação", () => {
    expect(mensagemDeErro(new ErroConflito("E-mail já cadastrado."))).toBe("E-mail já cadastrado.");
  });

  it("mensagemDeErro esconde detalhes de erros inesperados", () => {
    expect(mensagemDeErro(new Error("SQLITE_CORRUPT segredo"))).toBe("Ocorreu um erro inesperado. Tente novamente.");
    expect(mensagemDeErro("qualquer coisa")).toBe("Ocorreu um erro inesperado. Tente novamente.");
  });
});
