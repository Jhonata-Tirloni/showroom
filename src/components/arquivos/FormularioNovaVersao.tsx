"use client";

import { useEffect, useRef, useState } from "react";
import type { EstadoAcao } from "@/actions/estado";
import { useFormularioAcao } from "@/components/ui/useFormularioAcao";
import { Alerta, Botao } from "@/components/ui";

interface FormularioNovaVersaoProps {
  acao: (anterior: EstadoAcao, form: FormData) => Promise<EstadoAcao>;
}

export function FormularioNovaVersao({ acao }: FormularioNovaVersaoProps) {
  const { estado, pendente, acao: enviar, aoEnviar } = useFormularioAcao(acao);
  const ref = useRef<HTMLFormElement>(null);
  const [nomeArquivo, setNomeArquivo] = useState<string>();

  useEffect(() => {
    if (estado.sucesso) ref.current?.reset();
  }, [estado]);

  return (
    <form ref={ref} action={enviar} onSubmit={aoEnviar} onReset={() => setNomeArquivo(undefined)} className="flex flex-col gap-3">
      {estado.erro && <Alerta tipo="erro">{estado.erro}</Alerta>}
      {estado.sucesso && <Alerta tipo="sucesso">{estado.sucesso}</Alerta>}
      <label className="flex cursor-pointer items-center gap-3 border border-dashed border-tinta/50 px-3 py-2.5 text-sm transition-colors hover:border-tinta has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-sinal">
        <span className="shrink-0 border border-tinta/70 px-2 py-1 text-xs font-medium">Escolher arquivo</span>
        <span className="truncate text-tinta-suave">{nomeArquivo ?? "Nenhum arquivo selecionado"}</span>
        <input
          type="file"
          name="arquivo"
          accept=".html,.htm,text/html"
          required
          aria-label="Arquivo da nova versão"
          onChange={(e) => setNomeArquivo(e.target.files?.[0]?.name)}
          className="sr-only"
        />
      </label>
      <Botao type="submit" compacto disabled={pendente}>
        {pendente ? "Enviando…" : "Publicar nova versão"}
      </Botao>
    </form>
  );
}
