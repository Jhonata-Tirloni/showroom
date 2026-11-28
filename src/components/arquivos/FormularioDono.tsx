"use client";

import { useActionState } from "react";
import { ESTADO_INICIAL, type EstadoAcao } from "@/actions/estado";
import { Alerta, Botao, Selecao } from "@/components/ui";
import type { UsuarioResumo } from "@/types/arquivo";

interface FormularioDonoProps {
  acao: (anterior: EstadoAcao, form: FormData) => Promise<EstadoAcao>;
  usuarios: UsuarioResumo[];
  donoAtualId: string;
}

/** Somente administradores: transfere a propriedade do arquivo. */
export function FormularioDono({ acao, usuarios, donoAtualId }: FormularioDonoProps) {
  const [estado, enviar, pendente] = useActionState(acao, ESTADO_INICIAL);
  return (
    <form action={enviar} className="flex flex-col gap-4">
      {estado.erro && <Alerta tipo="erro">{estado.erro}</Alerta>}
      {estado.sucesso && <Alerta tipo="sucesso">{estado.sucesso}</Alerta>}
      <Selecao rotulo="Dono do arquivo" name="donoId" defaultValue={donoAtualId}>
        {usuarios.map((u) => (
          <option key={u.id} value={u.id}>
            {u.nome} — {u.email}
          </option>
        ))}
      </Selecao>
      <Botao type="submit" variante="secundario" compacto disabled={pendente}>
        {pendente ? "Transferindo…" : "Transferir propriedade"}
      </Botao>
    </form>
  );
}
