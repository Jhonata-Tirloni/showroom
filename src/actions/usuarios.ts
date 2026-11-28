"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { obterDb } from "@/lib/db";
import { criarUsuarioService, type UsuarioService } from "@/services/usuarioService";
import type { Papel, Usuario } from "@/types/usuario";
import { executar, texto, type EstadoAcao } from "./estado";

const CAMINHO = "/admin/usuarios";

/** Garante admin logado, executa a operação e atualiza a listagem. */
async function comServico<T>(fn: (servico: UsuarioService, ator: Usuario) => Promise<T>): Promise<T> {
  const ator = await exigirAdmin();
  const resultado = await fn(criarUsuarioService(await obterDb()), ator);
  revalidatePath(CAMINHO);
  return resultado;
}

export async function criarUsuarioAction(_anterior: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  return executar(() =>
    comServico(async (s, ator) => {
      const novo = await s.criarUsuario(ator, {
        nome: texto(form, "nome"),
        email: texto(form, "email"),
        senha: texto(form, "senha"),
        papel: texto(form, "papel") as Papel,
      });
      return `Usuário ${novo.nome} criado com sucesso.`;
    }),
  );
}

export async function alterarPapelAction(id: string, papel: Papel): Promise<EstadoAcao> {
  return executar(() => comServico(async (s, ator) => void (await s.alterarPapel(ator, id, papel))));
}

export async function definirAtivoAction(id: string, ativo: boolean): Promise<EstadoAcao> {
  return executar(() => comServico(async (s, ator) => void (await s.definirAtivo(ator, id, ativo))));
}

export async function redefinirSenhaAction(id: string, novaSenha: string): Promise<EstadoAcao> {
  return executar(() =>
    comServico(async (s, ator) => {
      await s.redefinirSenha(ator, id, novaSenha);
      return "Senha redefinida.";
    }),
  );
}
