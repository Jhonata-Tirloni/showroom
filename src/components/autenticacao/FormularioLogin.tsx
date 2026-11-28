"use client";

import { entrarAction } from "@/actions/autenticacao";
import { useFormularioAcao } from "@/components/ui/useFormularioAcao";
import { Alerta, Botao, Campo } from "@/components/ui";

export function FormularioLogin() {
  const { estado, pendente, acao, aoEnviar } = useFormularioAcao(entrarAction);
  return (
    <form action={acao} onSubmit={aoEnviar} className="flex flex-col gap-6">
      {estado.erro && <Alerta tipo="erro">{estado.erro}</Alerta>}
      <Campo rotulo="E-mail" name="email" type="email" autoComplete="email" required />
      <Campo rotulo="Senha" name="senha" type="password" autoComplete="current-password" required />
      <Botao type="submit" disabled={pendente} className="mt-2">
        {pendente ? "Entrando…" : "Entrar"}
      </Botao>
    </form>
  );
}
