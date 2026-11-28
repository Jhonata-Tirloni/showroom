import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { jwtVerify, SignJWT } from "jose";
import { PAPEIS, type Papel } from "@/types/usuario";

export const NOME_COOKIE_SESSAO = "showroom_sessao";
export const DURACAO_SESSAO_SEGUNDOS = 8 * 60 * 60;
const TAMANHO_MINIMO_SEGREDO = 32;
const ARQUIVO_SEGREDO_DEV = path.join(process.cwd(), "data", "segredo-sessao");

export interface DadosSessao {
  usuarioId: string;
  papel: Papel;
}

/**
 * Segredo usado para assinar a sessão.
 * Produção: obrigatório via SESSAO_SEGREDO. Desenvolvimento: gerado e salvo em data/ na primeira execução.
 */
export function obterSegredoSessao(arquivoDev: string = ARQUIVO_SEGREDO_DEV): string {
  const doAmbiente = process.env.SESSAO_SEGREDO;
  if (doAmbiente) {
    if (doAmbiente.length < TAMANHO_MINIMO_SEGREDO) {
      throw new Error(`SESSAO_SEGREDO deve ter no mínimo ${TAMANHO_MINIMO_SEGREDO} caracteres.`);
    }
    return doAmbiente;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Defina a variável de ambiente SESSAO_SEGREDO em produção.");
  }
  if (fs.existsSync(/*turbopackIgnore: true*/ arquivoDev)) return fs.readFileSync(/*turbopackIgnore: true*/ arquivoDev, "utf8").trim();
  const gerado = crypto.randomBytes(48).toString("base64url");
  fs.mkdirSync(/*turbopackIgnore: true*/ path.dirname(arquivoDev), { recursive: true });
  fs.writeFileSync(/*turbopackIgnore: true*/ arquivoDev, gerado, { mode: 0o600 });
  return gerado;
}

const chave = (segredo: string): Uint8Array => new TextEncoder().encode(segredo);

export function criarTokenSessao(dados: DadosSessao, segredo: string): Promise<string> {
  return new SignJWT({ papel: dados.papel })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(dados.usuarioId)
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_SESSAO_SEGUNDOS}s`)
    .sign(chave(segredo));
}

/** Retorna os dados da sessão ou null se o token for ausente, inválido ou expirado. */
export async function verificarTokenSessao(token: string | undefined, segredo: string): Promise<DadosSessao | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave(segredo), { algorithms: ["HS256"] });
    const papel = payload.papel;
    if (!payload.sub || !PAPEIS.includes(papel as Papel)) return null;
    return { usuarioId: payload.sub, papel: papel as Papel };
  } catch {
    return null;
  }
}
