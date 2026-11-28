"use client";

import { useActionState } from "react";
import { instalarAction } from "@/actions/autenticacao";
import { ESTADO_INICIAL } from "@/actions/estado";
import { Alerta, Botao, Campo } from "@/components/ui";

export function FormularioInstalacao() {
  const [estado, acao, pendente] = useActionState(instalarAction, ESTADO_INICIAL);
  return (
    <form action={acao} className="flex flex-col gap-6">
      {estado.erro && <Alerta tipo="erro">{estado.erro}</Alerta>}
      <Campo rotulo="Nome" name="nome" autoComplete="name" required />
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
      <Campo rotulo="Senha (mín. 8 caracteres)" name="senha" type="password" autoComplete="new-password" minLength={8} required />
      <Botao type="submit" disabled={pendente} className="mt-2">
        {pendente ? "Criando…" : "Criar administrador"}
      </Botao>
    </form>
  );
}
