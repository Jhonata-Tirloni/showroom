import type { NextRequest } from "next/server";
import { obterUsuarioAtual } from "@/lib/auth";
import { ErroNaoEncontrado } from "@/lib/erros";
import { criarRespostaHtmlIsolada } from "@/lib/respostaHtml";
import { obterServicos } from "@/lib/servicos";

interface Contexto {
  params: Promise<{ id: string }>;
}

const texto = (mensagem: string, status: number): Response =>
  new Response(mensagem, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

/** Entrega o HTML de um arquivo (versão atual ou ?versao=N) isolado em sandbox. */
export async function GET(request: NextRequest, { params }: Contexto): Promise<Response> {
  const usuario = await obterUsuarioAtual();
  if (!usuario) return texto("Você precisa entrar para continuar.", 401);

  const { id } = await params;
  const versaoParam = request.nextUrl.searchParams.get("versao");
  const versao = versaoParam === null ? undefined : Number(versaoParam);
  if (versao !== undefined && (!Number.isInteger(versao) || versao < 1)) return texto("Versão inválida.", 400);

  try {
    const { arquivos } = await obterServicos();
    return criarRespostaHtmlIsolada(await arquivos.obterConteudo(usuario, id, versao));
  } catch (erro: unknown) {
    if (erro instanceof ErroNaoEncontrado) return texto(erro.message, 404);
    throw erro;
  }
}
