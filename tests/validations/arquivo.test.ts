import { describe, expect, it } from "vitest";
import { LIMITE_BYTES_ARQUIVO, validarArquivoHtml } from "@/validations/arquivo";
import { ErroValidacao } from "@/lib/erros";

const html = (s = "<html></html>") => Buffer.from(s);

describe("validarArquivoHtml", () => {
  it("aceita .html e .htm (sem diferenciar maiúsculas)", () => {
    expect(() => validarArquivoHtml({ nome: "a.html", tipo: "text/html", conteudo: html() })).not.toThrow();
    expect(() => validarArquivoHtml({ nome: "A.HTM", tipo: "", conteudo: html() })).not.toThrow();
  });

  it("recusa outras extensões", () => {
    expect(() => validarArquivoHtml({ nome: "a.pdf", tipo: "application/pdf", conteudo: html() })).toThrow("Envie um arquivo .html ou .htm.");
  });

  it("recusa arquivo vazio", () => {
    expect(() => validarArquivoHtml({ nome: "a.html", tipo: "text/html", conteudo: Buffer.alloc(0) })).toThrow("O arquivo está vazio.");
  });

  it("recusa arquivo acima do limite de 10 MB", () => {
    expect(LIMITE_BYTES_ARQUIVO).toBe(10 * 1024 * 1024);
    const grande = Buffer.alloc(LIMITE_BYTES_ARQUIVO + 1, 0x61);
    expect(() => validarArquivoHtml({ nome: "a.html", tipo: "text/html", conteudo: grande })).toThrow(ErroValidacao);
  });

  it("recusa conteúdo binário (não texto)", () => {
    expect(() => validarArquivoHtml({ nome: "a.html", tipo: "text/html", conteudo: Buffer.from([0x00, 0x01, 0x02]) })).toThrow("O arquivo não parece ser um HTML de texto.");
  });
});
