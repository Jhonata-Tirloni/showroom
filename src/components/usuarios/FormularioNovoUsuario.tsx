"use client";

import { useEffect, useRef } from "react";
import { criarUsuarioAction } from "@/actions/usuarios";
import { useFormularioAcao } from "@/components/ui/useFormularioAcao";
import { Alerta, Botao, Campo, Selecao } from "@/components/ui";

export function FormularioNovoUsuario() {
  const { estado, pendente, acao, aoEnviar } = useFormularioAcao(criarUsuarioAction);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (estado.sucesso) formRef.current?.reset();
  }, [estado]);

  return (
    <form ref={formRef} action={acao} onSubmit={aoEnviar} className="flex flex-col gap-5">
      {estado.erro && <Alerta tipo="erro">{estado.erro}</Alerta>}
      {estado.sucesso && <Alerta tipo="sucesso">{estado.sucesso}</Alerta>}
      <Campo rotulo="Nome" name="nome" required />
      <Campo rotulo="E-mail" name="email" type="email" required />
      <Campo rotulo="Senha inicial" name="senha" type="password" minLength={8} autoComplete="new-password" required />
      <Selecao rotulo="Papel" name="papel" defaultValue="usuario">
        <option value="usuario">Usuário</option>
        <option value="admin">Administrador</option>
      </Selecao>
      <Botao type="submit" disabled={pendente}>
        {pendente ? "Criando…" : "Criar usuário"}
      </Botao>
    </form>
  );
}
