import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { alterarDonoAction, atualizarDadosAction } from "@/actions/arquivos";
import { FormularioArquivo } from "@/components/arquivos/FormularioArquivo";
import { FormularioDono } from "@/components/arquivos/FormularioDono";
import { Rotulo } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { ErroNaoEncontrado } from "@/lib/erros";
import { obterServicos } from "@/lib/servicos";

export const metadata = { title: "Editar arquivo — Showroom" };

interface PaginaEditarProps {
  params: Promise<{ id: string }>;
}

export default async function PaginaEditarArquivo({ params }: PaginaEditarProps) {
  const { id } = await params;
  const ator = await exigirUsuario();
  const { arquivos, usuarios } = await obterServicos();

  const arquivo = await arquivos.obterDetalhe(ator, id).catch((erro: unknown) => {
    if (erro instanceof ErroNaoEncontrado) notFound();
    throw erro;
  });
  if (!arquivo.podeEditar) redirect(`/arquivos/${id}`);

  // Todos os usuários ativos; o compartilhamento exclui o dono (que pode não ser quem está editando, se for admin).
  const ativos = [{ id: ator.id, nome: ator.nome, email: ator.email }, ...(await usuarios.listarParaCompartilhar(ator))];
  const compartilhaveis = ativos.filter((u) => u.id !== arquivo.dono.id);
  const ehAdmin = ator.papel === "admin";

  return (
    <div className="grid max-w-6xl gap-12 lg:grid-cols-[1fr_280px]">
      <div>
        <Link href={`/arquivos/${id}`} className="font-mono text-xs uppercase tracking-[0.14em] text-tinta-suave hover:text-tinta">
          ← {arquivo.titulo}
        </Link>
        <Rotulo>
          <span className="mt-6 block">Editar dados · versão atual v{arquivo.versaoAtual}</span>
        </Rotulo>
        <h1 className="mt-2 mb-10 text-4xl font-semibold tracking-tight">Editar arquivo</h1>
        <FormularioArquivo acao={atualizarDadosAction.bind(null, id)} usuarios={compartilhaveis} inicial={arquivo} />
      </div>
      {ehAdmin && (
        <aside className="h-fit border border-linha bg-superficie p-6 lg:mt-24">
          <h2 className="font-semibold">Administração</h2>
          <p className="mt-1 mb-5 text-sm text-tinta-suave">Transfira o arquivo quando o dono sair da equipe.</p>
          <FormularioDono acao={alterarDonoAction.bind(null, id)} usuarios={ativos} donoAtualId={arquivo.dono.id} />
        </aside>
      )}
    </div>
  );
}
