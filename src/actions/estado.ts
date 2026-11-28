import { mensagemDeErro } from "@/lib/erros";

export interface EstadoAcao {
  erro?: string;
  sucesso?: string;
}

export const ESTADO_INICIAL: EstadoAcao = {};

/** Executa a regra de negócio e converte erros em mensagem amigável para o formulário. */
export async function executar(fn: () => Promise<string | void>): Promise<EstadoAcao> {
  try {
    const sucesso = await fn();
    return sucesso ? { sucesso } : {};
  } catch (erro: unknown) {
    return { erro: mensagemDeErro(erro) };
  }
}

export function texto(form: FormData, campo: string): string {
  const valor = form.get(campo);
  return typeof valor === "string" ? valor : "";
}
