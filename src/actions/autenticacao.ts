"use server";

import { redirect } from "next/navigation";
import { encerrarSessao, iniciarSessao } from "@/lib/auth";
import { obterServicos } from "@/lib/servicos";
import { executar, texto, type EstadoAcao } from "./estado";

export async function instalarAction(_anterior: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  const estado = await executar(async () => {
    const admin = await (await obterServicos()).usuarios.instalar({
      nome: texto(form, "nome"),
      email: texto(form, "email"),
      senha: texto(form, "senha"),
    });
    await iniciarSessao(admin);
  });
  if (estado.erro) return estado;
  redirect("/");
}

export async function entrarAction(_anterior: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  const estado = await executar(async () => {
    const usuario = await (await obterServicos()).usuarios.autenticar({
      email: texto(form, "email"),
      senha: texto(form, "senha"),
    });
    await iniciarSessao(usuario);
  });
  if (estado.erro) return estado;
  redirect("/");
}

export async function sairAction(): Promise<void> {
  await encerrarSessao();
  redirect("/login");
}
