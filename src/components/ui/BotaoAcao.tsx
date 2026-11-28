"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { EstadoAcao } from "@/actions/estado";
import { Alerta, Botao } from "./index";

interface BotaoAcaoProps {
  acao: () => Promise<EstadoAcao>;
  children: ReactNode;
  confirmar?: string;
  variante?: "primario" | "secundario" | "perigo";
  compacto?: boolean;
}

/** Botão que dispara uma server action, com confirmação opcional e feedback inline. */
export function BotaoAcao({ acao, children, confirmar, variante = "secundario", compacto = true }: BotaoAcaoProps) {
  const [estado, setEstado] = useState<EstadoAcao>({});
  const [pendente, iniciar] = useTransition();

  function clicar(): void {
    if (confirmar && !window.confirm(confirmar)) return;
    iniciar(async () => setEstado((await acao()) ?? {}));
  }

  return (
    <span className="inline-flex flex-col gap-2">
      <Botao type="button" variante={variante} compacto={compacto} disabled={pendente} onClick={clicar}>
        {pendente ? "Aguarde…" : children}
      </Botao>
      {estado.erro && <Alerta tipo="erro">{estado.erro}</Alerta>}
      {estado.sucesso && <Alerta tipo="sucesso">{estado.sucesso}</Alerta>}
    </span>
  );
}
