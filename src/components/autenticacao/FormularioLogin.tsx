"use client";

import { useActionState } from "react";
import { entrarAction } from "@/actions/autenticacao";
import { ESTADO_INICIAL } from "@/actions/estado";
import { Alerta, Botao, Campo } from "@/components/ui";

export function FormularioLogin() {
  const [estado, acao, pendente] = useActionState(entrarAction, ESTADO_INICIAL);
  return (
    <form action={acao} className="flex flex-col gap-6">
      {estado.erro && <Alerta tipo="erro">{estado.erro}</Alerta>}
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
      <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
      <Botao type="submit" disabled={pendente} className="mt-2">
        {pendente ? "Entrando…" : "Entrar"}
      </Botao>
    </form>
  );
}
