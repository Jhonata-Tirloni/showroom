import { z } from "zod";
import { PAPEIS } from "@/types/usuario";

const email = z.string().trim().toLowerCase().pipe(z.email({ error: "Informe um e-mail válido." }));
const senha = z.string().min(8, { error: "A senha deve ter no mínimo 8 caracteres." }).max(128, { error: "A senha deve ter no máximo 128 caracteres." });
const nome = z.string().trim().min(1, { error: "Informe o nome." }).max(120, { error: "O nome deve ter no máximo 120 caracteres." });
const papel = z.enum(PAPEIS, { error: "Papel inválido." });

export const esquemaInstalacao = z.object({ nome, email, senha });
export const esquemaCriarUsuario = z.object({ nome, email, senha, papel });
export const esquemaLogin = z.object({ email, senha: z.string().min(1, { error: "Informe a senha." }) });
export const esquemaSenha = senha;
export const esquemaPapel = papel;

export type DadosInstalacao = z.input<typeof esquemaInstalacao>;
export type DadosCriarUsuario = z.input<typeof esquemaCriarUsuario>;
export type DadosLogin = z.input<typeof esquemaLogin>;
