import Link from "next/link";
import type { ReactNode } from "react";
import { sairAction } from "@/actions/autenticacao";
import { Botao, Rotulo } from "@/components/ui";
import { NavegacaoPrincipal } from "@/components/navegacao/NavegacaoPrincipal";
import { AlternarTema } from "@/components/ui/AlternarTema";
import { exigirUsuario } from "@/lib/auth";
import { obterTemaEscolhido } from "@/lib/tema";

export default async function LayoutApp({ children }: { children: ReactNode }) {
  const [usuario, tema] = await Promise.all([exigirUsuario(), obterTemaEscolhido()]);
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-linha bg-papel/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:h-16 sm:flex-nowrap sm:px-8 sm:py-0">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            Showroom<span className="text-sinal">.</span>
          </Link>
          <NavegacaoPrincipal admin={usuario.papel === "admin"} />
          <div className="ml-auto flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{usuario.nome}</p>
              <Rotulo>{usuario.papel === "admin" ? "Administrador" : "Usuário"}</Rotulo>
            </div>
            <AlternarTema inicial={tema} />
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
