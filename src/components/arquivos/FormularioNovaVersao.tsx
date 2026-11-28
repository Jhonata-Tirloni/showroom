"use client";

import { useActionState, useEffect, useRef } from "react";
import { ESTADO_INICIAL, type EstadoAcao } from "@/actions/estado";
import { Alerta, Botao } from "@/components/ui";

interface FormularioNovaVersaoProps {
  acao: (anterior: EstadoAcao, form: FormData) => Promise<EstadoAcao>;
}

export function FormularioNovaVersao({ acao }: FormularioNovaVersaoProps) {
  const [estado, enviar, pendente] = useActionState(acao, ESTADO_INICIAL);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (estado.sucesso) ref.current?.reset();
  }, [estado]);

  return (
    <form ref={ref} action={enviar} className="flex flex-col gap-3">
      {estado.erro && <Alerta tipo="erro">{estado.erro}</Alerta>}
      {estado.sucesso && <Alerta tipo="sucesso">{estado.sucesso}</Alerta>}
      <input
        type="file"
        name="arquivo"
        accept=".html,.htm,text/html"
        required
        aria-label="Arquivo da nova versão"
        className="text-sm file:mr-3 file:h-8 file:cursor-pointer file:border file:border-tinta/70 file:bg-transparent file:px-3 file:text-xs file:font-medium file:text-tinta hover:file:bg-tinta hover:file:text-papel"
      />
      <Botao type="submit" compacto disabled={pendente}>
        {pendente ? "Enviando…" : "Publicar nova versão"}
      </Botao>
    </form>
  );
}
