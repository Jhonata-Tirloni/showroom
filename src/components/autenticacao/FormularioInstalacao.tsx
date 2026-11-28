"use client";

import { instalarAction } from "@/actions/autenticacao";
import { useFormularioAcao } from "@/components/ui/useFormularioAcao";
import { Alerta, Botao, Campo } from "@/components/ui";

export function FormularioInstalacao() {
  const { estado, pendente, acao, aoEnviar } = useFormularioAcao(instalarAction);
  return (
    <form action={acao} onSubmit={aoEnviar} className="flex flex-col gap-6">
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
