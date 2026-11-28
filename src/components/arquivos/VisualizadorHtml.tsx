"use client";

import { useRef } from "react";
import { Botao } from "@/components/ui";

interface VisualizadorHtmlProps {
  src: string;
  titulo: string;
}

/**
 * Componente React que exibe o HTML enviado.
 * O conteúdo roda em iframe sandbox SEM allow-same-origin: scripts funcionam,
 * mas não acessam cookies, sessão nem a página da galeria.
 */
export function VisualizadorHtml({ src, titulo }: VisualizadorHtmlProps) {
  const ref = useRef<HTMLIFrameElement>(null);

  return (
    <figure className="min-w-0 border-2 border-tinta bg-superficie shadow-[8px_8px_0_0_var(--color-tinta)]">
      <figcaption className="flex items-center justify-between gap-3 border-b-2 border-tinta px-3 py-2">
        <span className="hidden shrink-0 items-center gap-1.5 sm:flex" aria-hidden>
          <span className="size-2.5 rounded-full bg-sinal" />
          <span className="size-2.5 rounded-full bg-linha" />
          <span className="size-2.5 rounded-full bg-linha" />
        </span>
        <span className="min-w-0 truncate font-mono text-xs text-tinta-suave">{titulo}</span>
        <span className="flex shrink-0 gap-2">
          <Botao variante="secundario" compacto onClick={() => void ref.current?.requestFullscreen()}>
            Tela cheia
          </Botao>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center border border-tinta/70 px-3 text-xs font-medium transition-colors hover:bg-tinta hover:text-papel"
          >
            Nova aba ↗
          </a>
        </span>
      </figcaption>
      <iframe
        ref={ref}
        key={src}
        src={src}
        title={titulo}
        sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads"
        referrerPolicy="no-referrer"
        allow="fullscreen"
        className="block h-[72vh] w-full bg-white"
      />
    </figure>
  );
}
