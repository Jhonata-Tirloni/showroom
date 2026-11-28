import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { criarTokenSessao, obterSegredoSessao, verificarTokenSessao } from "@/lib/sessao";

const SEGREDO = "s".repeat(32);
const OUTRO = "o".repeat(32);

describe("sessao", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("cria e verifica um token válido", async () => {
    const token = await criarTokenSessao({ usuarioId: "u1", papel: "admin" }, SEGREDO);
    expect(await verificarTokenSessao(token, SEGREDO)).toEqual({ usuarioId: "u1", papel: "admin" });
  });

  it("rejeita token assinado com outro segredo", async () => {
    const token = await criarTokenSessao({ usuarioId: "u1", papel: "usuario" }, OUTRO);
    expect(await verificarTokenSessao(token, SEGREDO)).toBeNull();
  });

  it("rejeita token adulterado ou vazio", async () => {
    const token = await criarTokenSessao({ usuarioId: "u1", papel: "usuario" }, SEGREDO);
    expect(await verificarTokenSessao(token.slice(0, -2) + "xx", SEGREDO)).toBeNull();
    expect(await verificarTokenSessao("", SEGREDO)).toBeNull();
    expect(await verificarTokenSessao(undefined, SEGREDO)).toBeNull();
  });

  it("rejeita token expirado (validade de 8 horas)", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const token = await criarTokenSessao({ usuarioId: "u1", papel: "usuario" }, SEGREDO);
    vi.setSystemTime(new Date("2026-01-01T08:00:01Z"));
    expect(await verificarTokenSessao(token, SEGREDO)).toBeNull();
  });

  it("usa SESSAO_SEGREDO do ambiente quando definido", () => {
    vi.stubEnv("SESSAO_SEGREDO", SEGREDO);
    expect(obterSegredoSessao()).toBe(SEGREDO);
  });

  it("recusa SESSAO_SEGREDO curto demais", () => {
    vi.stubEnv("SESSAO_SEGREDO", "curto");
    expect(() => obterSegredoSessao()).toThrow(/32 caracteres/);
  });

  it("exige SESSAO_SEGREDO em produção", () => {
    vi.stubEnv("SESSAO_SEGREDO", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => obterSegredoSessao()).toThrow(/SESSAO_SEGREDO/);
  });

  it("em desenvolvimento gera e reutiliza um segredo local persistido", () => {
    vi.stubEnv("SESSAO_SEGREDO", "");
    vi.stubEnv("NODE_ENV", "development");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "showroom-seg-"));
    const arquivo = path.join(dir, "segredo-sessao");
    const primeiro = obterSegredoSessao(arquivo);
    expect(primeiro.length).toBeGreaterThanOrEqual(32);
    expect(obterSegredoSessao(arquivo)).toBe(primeiro);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
