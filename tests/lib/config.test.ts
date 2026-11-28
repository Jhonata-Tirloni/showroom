import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CONFIG_PADRAO, lerConfig, salvarConfig } from "@/lib/config";
import { ErroValidacao } from "@/lib/erros";

describe("config", () => {
  let dir: string;
  let arquivo: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "showroom-config-"));
    arquivo = path.join(dir, "config.json");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("retorna a configuração padrão (SQLite local) quando o arquivo não existe", () => {
    expect(lerConfig(arquivo)).toEqual(CONFIG_PADRAO);
    expect(CONFIG_PADRAO.dados).toEqual({ provedor: "sqlite", caminho: "data/showroom.sqlite" });
  });

  it("salva e lê de volta a mesma configuração", () => {
    const config = { dados: { provedor: "sqlite" as const, caminho: "outro.sqlite" } };
    salvarConfig(config, arquivo);
    expect(lerConfig(arquivo)).toEqual(config);
  });

  it("cria o diretório ao salvar quando ele não existe", () => {
    const aninhado = path.join(dir, "sub", "config.json");
    salvarConfig(CONFIG_PADRAO, aninhado);
    expect(fs.existsSync(aninhado)).toBe(true);
  });

  it("lança ErroValidacao para um arquivo de configuração inválido", () => {
    fs.writeFileSync(arquivo, JSON.stringify({ dados: { provedor: "oracle" } }));
    expect(() => lerConfig(arquivo)).toThrow(ErroValidacao);
  });

  it("lança ErroValidacao para JSON malformado", () => {
    fs.writeFileSync(arquivo, "{ não é json");
    expect(() => lerConfig(arquivo)).toThrow(ErroValidacao);
  });

  it("recusa salvar uma configuração inválida", () => {
    expect(() => salvarConfig({ dados: { provedor: "sqlite", caminho: "" } }, arquivo)).toThrow(ErroValidacao);
  });

  it("SQLITE_CAMINHO no ambiente sobrescreve o caminho do SQLite", () => {
    vi.stubEnv("SQLITE_CAMINHO", "/tmp/via-env.sqlite");
    expect(lerConfig(arquivo).dados).toEqual({ provedor: "sqlite", caminho: "/tmp/via-env.sqlite" });
  });
});
