import { describe, expect, it } from "vitest";
import { criarRespostaHtmlIsolada } from "@/lib/respostaHtml";

describe("criarRespostaHtmlIsolada", () => {
  const resposta = criarRespostaHtmlIsolada(Buffer.from("<p>oi</p>"));

  it("entrega o HTML com content-type utf-8", async () => {
    expect(resposta.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await resposta.text()).toBe("<p>oi</p>");
  });

  it("isola o conteúdo em sandbox sem allow-same-origin", () => {
    const csp = resposta.headers.get("content-security-policy") ?? "";
    expect(csp).toMatch(/(^|;\s*)sandbox allow-scripts/);
    expect(csp).not.toContain("allow-same-origin");
    expect(csp).toContain("frame-ancestors 'self'");
  });

  it("impede sniffing, cache compartilhado e enquadramento externo", () => {
    expect(resposta.headers.get("x-content-type-options")).toBe("nosniff");
    expect(resposta.headers.get("cache-control")).toBe("private, no-store");
    expect(resposta.headers.get("x-frame-options")).toBe("SAMEORIGIN");
  });
});
