import { describe, expect, it } from "vitest";
import { cabecalhosSeguranca, gerarNonce } from "@/lib/seguranca";

const diretiva = (csp: string, nome: string) => csp.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${nome} `)) ?? "";

describe("cabeçalhos de segurança", () => {
  it("gera nonces únicos em base64", () => {
    const a = gerarNonce();
    expect(a).toMatch(/^[A-Za-z0-9+/=]{20,}$/);
    expect(gerarNonce()).not.toBe(a);
  });

  it("CSP de produção usa nonce + strict-dynamic e não permite inline nem eval", () => {
    const csp = cabecalhosSeguranca("abc123", false)["Content-Security-Policy"];
    const script = diretiva(csp, "script-src");
    expect(script).toContain("'nonce-abc123'");
    expect(script).toContain("'strict-dynamic'");
    expect(script).not.toContain("'unsafe-inline'");
    expect(script).not.toContain("'unsafe-eval'");
    expect(diretiva(csp, "object-src")).toBe("object-src 'none'");
    expect(diretiva(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(diretiva(csp, "frame-src")).toBe("frame-src 'self'");
    expect(diretiva(csp, "form-action")).toBe("form-action 'self'");
  });

  it("em desenvolvimento permite eval (exigido pelo React em dev)", () => {
    expect(diretiva(cabecalhosSeguranca("n", true)["Content-Security-Policy"], "script-src")).toContain("'unsafe-eval'");
  });

  it("inclui os demais cabeçalhos de proteção", () => {
    expect(cabecalhosSeguranca("n", false)).toMatchObject({
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    });
  });
});
