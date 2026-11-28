import { describe, expect, it } from "vitest";
import { criarLimitador } from "@/lib/limitador";

function relogio(inicio = 0) {
  let t = inicio;
  return { agora: () => t, avancar: (ms: number) => (t += ms) };
}

describe("limitador de tentativas", () => {
  const JANELA = 15 * 60_000;

  it("permite até o máximo de falhas e bloqueia a seguinte", () => {
    const r = relogio();
    const l = criarLimitador({ maxFalhas: 3, janelaMs: JANELA, agora: r.agora });
    for (let i = 0; i < 3; i++) {
      expect(l.verificar("a").permitido).toBe(true);
      l.registrarFalha("a");
    }
    expect(l.verificar("a")).toEqual({ permitido: false, segundosRestantes: 900 });
  });

  it("informa o tempo restante e libera após a janela", () => {
    const r = relogio();
    const l = criarLimitador({ maxFalhas: 1, janelaMs: JANELA, agora: r.agora });
    l.registrarFalha("a");
    r.avancar(10 * 60_000);
    expect(l.verificar("a")).toEqual({ permitido: false, segundosRestantes: 300 });
    r.avancar(5 * 60_000 + 1);
    expect(l.verificar("a").permitido).toBe(true);
  });

  it("chaves são independentes", () => {
    const l = criarLimitador({ maxFalhas: 1, janelaMs: JANELA, agora: relogio().agora });
    l.registrarFalha("a");
    expect(l.verificar("b").permitido).toBe(true);
  });

  it("limpar zera as falhas da chave", () => {
    const l = criarLimitador({ maxFalhas: 1, janelaMs: JANELA, agora: relogio().agora });
    l.registrarFalha("a");
    l.limpar("a");
    expect(l.verificar("a").permitido).toBe(true);
  });

  it("descarta entradas expiradas para não crescer sem limite", () => {
    const r = relogio();
    const l = criarLimitador({ maxFalhas: 5, janelaMs: 1000, agora: r.agora, maxChaves: 10 });
    for (let i = 0; i < 10; i++) l.registrarFalha(`k${i}`);
    r.avancar(2000);
    l.registrarFalha("nova");
    expect(l.tamanho()).toBe(1);
  });
});
