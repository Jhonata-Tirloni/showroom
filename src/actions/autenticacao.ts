"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { encerrarSessao, iniciarSessao } from "@/lib/auth";
import { obterServicos } from "@/lib/servicos";
import { executar, texto, type EstadoAcao } from "./estado";

/** IP do cliente (primeiro de X-Forwarded-For quando atrás de proxy reverso). */
async function ipDoCliente(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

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
    const usuario = await (await obterServicos()).login.entrar({
      email: texto(form, "email"),
      senha: texto(form, "senha"),
      ip: await ipDoCliente(),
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
