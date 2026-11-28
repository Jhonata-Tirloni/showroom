import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CONFIG_PADRAO, lerConfig, mascararUrl, salvarConfig, variaveisAmbienteAtivas } from "@/lib/config";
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
    expect(CONFIG_PADRAO).toEqual({
      dados: { provedor: "sqlite", caminho: "data/showroom.sqlite" },
      arquivos: { provedor: "banco" },
    });
  });

  it("salva e lê de volta a mesma configuração", () => {
    const config = { dados: { provedor: "sqlite" as const, caminho: "outro.sqlite" }, arquivos: { provedor: "banco" as const } };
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
    expect(() => salvarConfig({ dados: { provedor: "sqlite", caminho: "" }, arquivos: { provedor: "banco" } }, arquivo)).toThrow(ErroValidacao);
  });

  it("SQLITE_CAMINHO no ambiente sobrescreve o caminho do SQLite", () => {
    vi.stubEnv("SQLITE_CAMINHO", "/tmp/via-env.sqlite");
    expect(lerConfig(arquivo).dados).toEqual({ provedor: "sqlite", caminho: "/tmp/via-env.sqlite" });
  });

  it("lê configuração antiga (sem 'arquivos') usando o próprio banco como armazenamento", () => {
    fs.writeFileSync(arquivo, JSON.stringify({ dados: { provedor: "sqlite", caminho: "x.sqlite" } }));
    expect(lerConfig(arquivo).arquivos).toEqual({ provedor: "banco" });
  });

  it("aceita PostgreSQL para dados e MongoDB para arquivos", () => {
    const config = {
      dados: { provedor: "postgres" as const, url: "postgres://app:segredo@db:5432/showroom" },
      arquivos: { provedor: "mongodb" as const, url: "mongodb://mongo:27017", banco: "showroom_arquivos" },
    };
    salvarConfig(config, arquivo);
    expect(lerConfig(arquivo)).toEqual(config);
  });

  it.each([
    [{ provedor: "postgres", url: "http://db:5432/x" }, { provedor: "banco" }],
    [{ provedor: "sqlite", caminho: "x.sqlite" }, { provedor: "mongodb", url: "http://mongo", banco: "b" }],
    [{ provedor: "sqlite", caminho: "x.sqlite" }, { provedor: "mongodb", url: "mongodb://mongo", banco: "nome inválido" }],
  ])("recusa URLs e nomes inválidos (%o, %o)", (dados, arquivos) => {
    expect(() => salvarConfig({ dados, arquivos } as never, arquivo)).toThrow(ErroValidacao);
  });

  it("POSTGRES_URL e MONGODB_URL/MONGODB_BANCO no ambiente sobrescrevem o arquivo", () => {
    vi.stubEnv("POSTGRES_URL", "postgresql://u:p@h/db");
    vi.stubEnv("MONGODB_URL", "mongodb+srv://c.example.net");
    vi.stubEnv("MONGODB_BANCO", "arquivos");
    expect(lerConfig(arquivo)).toEqual({
      dados: { provedor: "postgres", url: "postgresql://u:p@h/db" },
      arquivos: { provedor: "mongodb", url: "mongodb+srv://c.example.net", banco: "arquivos" },
    });
    expect(variaveisAmbienteAtivas()).toEqual(["POSTGRES_URL", "MONGODB_URL", "MONGODB_BANCO"]);
  });

  it("sem variáveis de ambiente, nenhuma é reportada como ativa", () => {
    vi.stubEnv("SQLITE_CAMINHO", "");
    vi.stubEnv("POSTGRES_URL", "");
    vi.stubEnv("MONGODB_URL", "");
    vi.stubEnv("MONGODB_BANCO", "");
    expect(variaveisAmbienteAtivas()).toEqual([]);
  });

  it.each([
    ["postgres://app:segredo@db:5432/showroom", "postgres://app:****@db:5432/showroom"],
    ["mongodb+srv://u:p%40ss@c.example.net/x", "mongodb+srv://u:****@c.example.net/x"],
    ["mongodb://mongo:27017", "mongodb://mongo:27017"],
    ["não é url", "****"],
  ])("mascararUrl(%s) esconde a senha", (url, esperado) => {
    expect(mascararUrl(url)).toBe(esperado);
  });
});
