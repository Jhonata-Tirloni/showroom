"use client";

import { useState, useSyncExternalStore } from "react";
import { NOME_COOKIE_TEMA, type Tema } from "@/lib/temaCompartilhado";

const CONSULTA_ESCURO = "(prefers-color-scheme: dark)";

function assinarSistema(avisar: () => void): () => void {
  const consulta = window.matchMedia(CONSULTA_ESCURO);
  consulta.addEventListener("change", avisar);
  return () => consulta.removeEventListener("change", avisar);
}

interface AlternarTemaProps {
  /** Tema salvo no cookie (lido pelo servidor), ou null para seguir o sistema. */
  inicial: Tema | null;
}

/** Botão sol/lua: alterna entre claro e escuro e guarda a escolha por um ano. */
export function AlternarTema({ inicial }: AlternarTemaProps) {
  const [escolhido, setEscolhido] = useState<Tema | null>(inicial);
  const sistemaEscuro = useSyncExternalStore(
    assinarSistema,
    () => window.matchMedia(CONSULTA_ESCURO).matches,
    () => false,
  );
  const atual: Tema = escolhido ?? (sistemaEscuro ? "escuro" : "claro");
  const proximo: Tema = atual === "escuro" ? "claro" : "escuro";

  function alternar(): void {
    document.documentElement.dataset.tema = proximo;
    document.cookie = `${NOME_COOKIE_TEMA}=${proximo}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    setEscolhido(proximo);
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={proximo === "claro" ? "Mudar para tema claro" : "Mudar para tema escuro"}
      title={proximo === "claro" ? "Tema claro" : "Tema escuro"}
      className="inline-flex size-8 cursor-pointer items-center justify-center border border-current/30 text-current transition-colors hover:border-current"
    >
      {atual === "escuro" ? (
        // Sol: está escuro, clique para clarear.
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        // Lua: está claro, clique para escurecer.
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  );
}
