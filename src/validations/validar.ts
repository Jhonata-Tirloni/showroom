import type { z } from "zod";
import { ErroValidacao } from "@/lib/erros";

/** Valida a entrada com o esquema e lança ErroValidacao com a primeira mensagem amigável. */
export function validar<T extends z.ZodType>(esquema: T, entrada: unknown): z.output<T> {
  const r = esquema.safeParse(entrada);
  if (!r.success) throw new ErroValidacao(r.error.issues[0]?.message ?? "Dados inválidos.");
  return r.data;
}
