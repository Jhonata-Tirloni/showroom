/**
 * O HTML enviado pelos usuários é código não confiável. Ele é servido com CSP `sandbox`
 * SEM `allow-same-origin`: roda em uma origem opaca, sem acesso a cookies, sessão ou à aplicação.
 */
const CSP_SANDBOX = [
  "sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads",
  "frame-ancestors 'self'",
].join("; ");

export function criarRespostaHtmlIsolada(conteudo: Buffer): Response {
  return new Response(new Uint8Array(conteudo), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": CSP_SANDBOX,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
