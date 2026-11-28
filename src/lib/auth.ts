import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { criarUsuarioService } from "@/services/usuarioService";
import type { Usuario } from "@/types/usuario";
import { obterDb } from "./db";
import { criarTokenSessao, DURACAO_SESSAO_SEGUNDOS, NOME_COOKIE_SESSAO, obterSegredoSessao, verificarTokenSessao } from "./sessao";

/** Usuário logado e ativo, conferido no banco (não confia apenas no token). */
export async function obterUsuarioAtual(): Promise<Usuario | null> {
  const token = (await cookies()).get(NOME_COOKIE_SESSAO)?.value;
  const sessao = await verificarTokenSessao(token, obterSegredoSessao());
  if (!sessao) return null;
  return criarUsuarioService(await obterDb()).obterUsuarioAtivo(sessao.usuarioId);
}

export async function exigirUsuario(): Promise<Usuario> {
  const usuario = await obterUsuarioAtual();
  if (!usuario) redirect("/login");
  return usuario;
}

export async function exigirAdmin(): Promise<Usuario> {
  const usuario = await exigirUsuario();
  if (usuario.papel !== "admin") redirect("/");
  return usuario;
}

export async function iniciarSessao(usuario: Usuario): Promise<void> {
  const token = await criarTokenSessao({ usuarioId: usuario.id, papel: usuario.papel }, obterSegredoSessao());
  (await cookies()).set(NOME_COOKIE_SESSAO, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACAO_SESSAO_SEGUNDOS,
  });
}

export async function encerrarSessao(): Promise<void> {
  (await cookies()).delete(NOME_COOKIE_SESSAO);
}
