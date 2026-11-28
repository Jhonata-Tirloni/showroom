"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

interface ItemNavegacao {
  href: string;
  rotulo: string;
  /** Decide se o item corresponde à página atual. */
  ativo: (caminho: string, escopo: string | null) => boolean;
}

const ITENS: ItemNavegacao[] = [
  { href: "/", rotulo: "Início", ativo: (c, e) => c === "/" && e !== "meus" },
  { href: "/?escopo=meus", rotulo: "Meus HTML's", ativo: (c, e) => c === "/" && e === "meus" },
];

const ITENS_ADMIN: ItemNavegacao[] = [
  { href: "/admin/arquivos", rotulo: "Todos os arquivos", ativo: (c) => c.startsWith("/admin/arquivos") },
  { href: "/admin/usuarios", rotulo: "Usuários", ativo: (c) => c.startsWith("/admin/usuarios") },
  { href: "/admin/configuracoes", rotulo: "Configurações", ativo: (c) => c.startsWith("/admin/configuracoes") },
];

export function NavegacaoPrincipal({ admin }: { admin: boolean }) {
  const caminho = usePathname();
  const escopo = useSearchParams().get("escopo");
  const itens = admin ? [...ITENS, ...ITENS_ADMIN] : ITENS;

  return (
    // No celular a navegação vira uma segunda linha com rolagem própria.
    <nav
      aria-label="Navegação principal"
      className="order-last -mx-4 flex w-[calc(100%+2rem)] gap-6 overflow-x-auto whitespace-nowrap px-4 pb-1 text-sm sm:order-none sm:mx-0 sm:w-auto sm:overflow-visible sm:px-0 sm:pb-0"
    >
      {itens.map((item) => {
        const ativo = item.ativo(caminho, escopo);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo ? "page" : undefined}
            className={`transition-colors ${ativo ? "font-medium text-tinta" : "text-tinta-suave hover:text-tinta"}`}
          >
            {item.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
