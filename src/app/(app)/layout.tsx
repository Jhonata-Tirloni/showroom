import Link from "next/link";
import type { ReactNode } from "react";
import { sairAction } from "@/actions/autenticacao";
import { Botao, Rotulo } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";

export default async function LayoutApp({ children }: { children: ReactNode }) {
  const usuario = await exigirUsuario();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-linha bg-papel/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:h-16 sm:flex-nowrap sm:px-8 sm:py-0">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            Showroom<span className="text-sinal">.</span>
          </Link>
          {/* No celular a navegação vira uma segunda linha com rolagem própria. */}
          <nav aria-label="Navegação principal" className="order-last -mx-4 flex w-[calc(100%+2rem)] gap-6 overflow-x-auto whitespace-nowrap px-4 pb-1 text-sm sm:order-none sm:mx-0 sm:w-auto sm:overflow-visible sm:px-0 sm:pb-0">
            <Link href="/" className="text-tinta-suave transition-colors hover:text-tinta">
              Galeria
            </Link>
            {usuario.papel === "admin" && (
              <>
                <Link href="/admin/arquivos" className="text-tinta-suave transition-colors hover:text-tinta">
                  Todos os arquivos
                </Link>
                <Link href="/admin/usuarios" className="text-tinta-suave transition-colors hover:text-tinta">
                  Usuários
                </Link>
                <Link href="/admin/configuracoes" className="text-tinta-suave transition-colors hover:text-tinta">
                  Configurações
                </Link>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{usuario.nome}</p>
              <Rotulo>{usuario.papel === "admin" ? "Administrador" : "Usuário"}</Rotulo>
            </div>
            <form action={sairAction}>
              <Botao type="submit" variante="secundario" compacto>
                Sair
              </Botao>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8 sm:py-14">{children}</main>
    </div>
  );
}
