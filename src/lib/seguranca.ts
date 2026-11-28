import crypto from "node:crypto";

export function gerarNonce(): string {
  return crypto.randomBytes(18).toString("base64");
}

/**
 * Cabeçalhos das páginas da aplicação. CSP com nonce por requisição (sem 'unsafe-inline' em scripts).
 * `frame-src 'self'` permite o iframe do visualizador; o HTML enviado tem a própria CSP sandbox.
 */
export function cabecalhosSeguranca(nonce: string, desenvolvimento: boolean): Record<string, string> {
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${desenvolvimento ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  return {
    "Content-Security-Policy": csp,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };
}
