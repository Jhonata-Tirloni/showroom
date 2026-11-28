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
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-4 sm:px-8">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            Showroom<span className="text-sinal">.</span>
          </Link>
          <nav aria-label="Navegação principal" className="flex gap-6 text-sm">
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
