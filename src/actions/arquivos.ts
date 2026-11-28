"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/auth";
import { ErroValidacao } from "@/lib/erros";
import { obterServicos } from "@/lib/servicos";
import type { ArquivoEnviado, DadosArquivo, Tag, Visibilidade } from "@/types/arquivo";
import { executar, texto, type EstadoAcao } from "./estado";

async function lerArquivo(form: FormData): Promise<ArquivoEnviado> {
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) throw new ErroValidacao("Selecione um arquivo HTML.");
  return { nome: arquivo.name, tipo: arquivo.type, conteudo: Buffer.from(await arquivo.arrayBuffer()) };
}

function lerDados(form: FormData): DadosArquivo {
  return {
    titulo: texto(form, "titulo"),
    descricao: texto(form, "descricao"),
    tag: texto(form, "tag") as Tag,
    visibilidade: texto(form, "visibilidade") as Visibilidade,
    compartilhadoCom: form.getAll("compartilhadoCom").filter((v): v is string => typeof v === "string"),
  };
}

function revalidarArquivo(id: string): void {
  revalidatePath("/");
  revalidatePath(`/arquivos/${id}`);
  revalidatePath("/admin/arquivos");
}

export async function enviarArquivoAction(_anterior: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  let id = "";
  const estado = await executar(async () => {
    const ator = await exigirUsuario();
    const { arquivos } = await obterServicos();
    id = (await arquivos.enviar(ator, { ...lerDados(form), arquivo: await lerArquivo(form) })).id;
    revalidatePath("/");
  });
  if (estado.erro) return estado;
  redirect(`/arquivos/${id}`);
}

export async function atualizarDadosAction(id: string, _anterior: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  const estado = await executar(async () => {
    const ator = await exigirUsuario();
    await (await obterServicos()).arquivos.atualizarDados(ator, id, lerDados(form));
    revalidarArquivo(id);
  });
  if (estado.erro) return estado;
  redirect(`/arquivos/${id}`);
}

export async function enviarNovaVersaoAction(id: string, _anterior: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  return executar(async () => {
    const ator = await exigirUsuario();
    const d = await (await obterServicos()).arquivos.enviarNovaVersao(ator, id, await lerArquivo(form));
    revalidarArquivo(id);
    return `Versão ${d.versaoAtual} publicada.`;
  });
}

export async function restaurarVersaoAction(id: string, numero: number): Promise<EstadoAcao> {
  return executar(async () => {
    const ator = await exigirUsuario();
    const d = await (await obterServicos()).arquivos.restaurarVersao(ator, id, numero);
    revalidarArquivo(id);
    return `Versão ${numero} restaurada como versão ${d.versaoAtual}.`;
  });
}

export async function alterarDonoAction(id: string, _anterior: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  return executar(async () => {
    const ator = await exigirUsuario();
    const d = await (await obterServicos()).arquivos.alterarDono(ator, id, texto(form, "donoId"));
    revalidarArquivo(id);
    return `Dono alterado para ${d.dono.nome}.`;
  });
}

export async function excluirArquivoAction(id: string): Promise<EstadoAcao> {
  const estado = await executar(async () => {
    const ator = await exigirUsuario();
    await (await obterServicos()).arquivos.excluir(ator, id);
    revalidarArquivo(id);
  });
  if (estado.erro) return estado;
  redirect("/");
}

export async function restaurarExcluidoAction(id: string): Promise<EstadoAcao> {
  return executar(async () => {
    const ator = await exigirUsuario();
    await (await obterServicos()).arquivos.restaurarExcluido(ator, id);
    revalidarArquivo(id);
    return "Arquivo restaurado.";
  });
}

export async function expurgarArquivoAction(id: string): Promise<EstadoAcao> {
  return executar(async () => {
    const ator = await exigirUsuario();
    await (await obterServicos()).arquivos.expurgar(ator, id);
    revalidarArquivo(id);
    return "Arquivo removido definitivamente.";
  });
}
