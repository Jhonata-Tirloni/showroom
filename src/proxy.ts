import { NextResponse, type NextRequest } from "next/server";
import { NOME_COOKIE_SESSAO, obterSegredoSessao, verificarTokenSessao } from "@/lib/sessao";

const ROTAS_PUBLICAS = ["/login", "/instalacao"];

/**
 * Verificação otimista: redireciona quem não tem sessão válida.
 * A autorização definitiva acontece nas páginas, actions e services.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  if (ROTAS_PUBLICAS.some((r) => pathname.startsWith(r))) return NextResponse.next();

  const sessao = await verificarTokenSessao(request.cookies.get(NOME_COOKIE_SESSAO)?.value, obterSegredoSessao());
  if (!sessao) return NextResponse.redirect(new URL("/login", request.url));
  if (pathname.startsWith("/admin") && sessao.papel !== "admin") return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
