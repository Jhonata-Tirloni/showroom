import "server-only";
import { cookies } from "next/headers";
import { NOME_COOKIE_TEMA, type Tema } from "./temaCompartilhado";

/** Tema escolhido pela pessoa (cookie), ou null para seguir o sistema operacional. */
export async function obterTemaEscolhido(): Promise<Tema | null> {
  const valor = (await cookies()).get(NOME_COOKIE_TEMA)?.value;
  return valor === "claro" || valor === "escuro" ? valor : null;
}
