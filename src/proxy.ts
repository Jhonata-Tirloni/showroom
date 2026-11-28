import { NextResponse, type NextRequest } from "next/server";
import { cabecalhosSeguranca, gerarNonce } from "@/lib/seguranca";
import { NOME_COOKIE_SESSAO, obterSegredoSessao, verificarTokenSessao } from "@/lib/sessao";

const ROTAS_PUBLICAS = ["/login", "/instalacao"];
// O HTML enviado é servido com sua própria CSP sandbox; não pode receber a CSP da aplicação.
const ROTA_CONTEUDO = /^\/api\/arquivos\/[^/]+\/conteudo$/;

/**
 * 1) Verificação otimista de sessão (a autorização definitiva acontece em páginas, actions e services).
 * 2) CSP com nonce por requisição e demais cabeçalhos de segurança.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  if (!ROTAS_PUBLICAS.some((r) => pathname.startsWith(r))) {
    const sessao = await verificarTokenSessao(request.cookies.get(NOME_COOKIE_SESSAO)?.value, obterSegredoSessao());
    if (!sessao) return NextResponse.redirect(new URL("/login", request.url));
    if (pathname.startsWith("/admin") && sessao.papel !== "admin") return NextResponse.redirect(new URL("/", request.url));
  }

  if (ROTA_CONTEUDO.test(pathname)) return NextResponse.next();

  const nonce = gerarNonce();
  const cabecalhos = cabecalhosSeguranca(nonce, process.env.NODE_ENV === "development");
  const requisicao = new Headers(request.headers);
  requisicao.set("x-nonce", nonce);
  requisicao.set("Content-Security-Policy", cabecalhos["Content-Security-Policy"]);

  const resposta = NextResponse.next({ request: { headers: requisicao } });
  for (const [nome, valor] of Object.entries(cabecalhos)) resposta.headers.set(nome, valor);
  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
