import Link from "next/link";
import { notFound } from "next/navigation";
import { enviarNovaVersaoAction, excluirArquivoAction, restaurarVersaoAction } from "@/actions/arquivos";
import { FormularioNovaVersao } from "@/components/arquivos/FormularioNovaVersao";
import { SeloTag, SeloVisibilidade } from "@/components/arquivos/SeloTag";
import { VisualizadorHtml } from "@/components/arquivos/VisualizadorHtml";
import { Rotulo } from "@/components/ui";
import { BotaoAcao } from "@/components/ui/BotaoAcao";
import { exigirUsuario } from "@/lib/auth";
import { ErroNaoEncontrado } from "@/lib/erros";
import { obterServicos } from "@/lib/servicos";
import { MAX_VERSOES } from "@/services/arquivoService";
import type { DetalheArquivo } from "@/types/arquivo";

interface PaginaArquivoProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ versao?: string }>;
}

const formatarDataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });
const formatarTamanho = (b: number): string => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`);

async function carregar(id: string): Promise<DetalheArquivo> {
  const ator = await exigirUsuario();
  try {
    return await (await obterServicos()).arquivos.obterDetalhe(ator, id);
  } catch (erro) {
    if (erro instanceof ErroNaoEncontrado) notFound();
    throw erro;
  }
}

export async function generateMetadata({ params }: PaginaArquivoProps) {
  const { id } = await params;
  return { title: `${(await carregar(id)).titulo} — Showroom` };
}

export default async function PaginaArquivo({ params, searchParams }: PaginaArquivoProps) {
  const { id } = await params;
  const arquivo = await carregar(id);
  const pedida = Number((await searchParams).versao);
  const versaoExibida = arquivo.versoes.some((v) => v.numero === pedida) ? pedida : arquivo.versaoAtual;
  // A versão sempre vai na URL: ao publicar/restaurar, a URL muda e o iframe recarrega o conteúdo novo.
  const src = `/api/arquivos/${id}/conteudo?versao=${versaoExibida}`;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/" className="font-mono text-xs uppercase tracking-[0.14em] text-tinta-suave hover:text-tinta">
          ← Galeria
        </Link>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <SeloTag tag={arquivo.tag} />
          <SeloVisibilidade visibilidade={arquivo.visibilidade} />
          <Rotulo>
            v{arquivo.versaoAtual} · {arquivo.dono.nome}
          </Rotulo>
        </div>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{arquivo.titulo}</h1>
          {arquivo.podeEditar && (
            <div className="flex flex-wrap items-start gap-2">
              <Link
                href={`/arquivos/${id}/editar`}
                className="inline-flex h-8 items-center border border-tinta/70 px-3 text-xs font-medium transition-colors hover:bg-tinta hover:text-papel"
              >
                Editar dados
              </Link>
              <BotaoAcao
                variante="perigo"
                acao={excluirArquivoAction.bind(null, id)}
                confirmar={`Excluir "${arquivo.titulo}"? Ele sairá da galeria (um administrador pode restaurá-lo).`}
              >
                Excluir
              </BotaoAcao>
            </div>
          )}
        </div>
        {arquivo.descricao && <p className="mt-3 max-w-3xl text-tinta-suave">{arquivo.descricao}</p>}
      </div>

      {versaoExibida !== arquivo.versaoAtual && (
        <p role="status" className="border-l-4 border-sinal bg-superficie px-4 py-3 text-sm">
          Você está vendo a <strong>versão {versaoExibida}</strong>.{" "}
          <Link href={`/arquivos/${id}`} className="underline underline-offset-4">
            Ver versão atual (v{arquivo.versaoAtual})
          </Link>
        </p>
      )}

      <div className="grid gap-10 xl:grid-cols-[1fr_300px]">
        <VisualizadorHtml src={src} titulo={`${arquivo.titulo} · v${versaoExibida}`} />

        <aside className="flex flex-col gap-10">
          <section aria-labelledby="titulo-versoes">
            <h2 id="titulo-versoes" className="flex items-baseline justify-between border-b-2 border-tinta pb-2 font-semibold">
              Versões <Rotulo>últimas {MAX_VERSOES}</Rotulo>
            </h2>
            <ol className="divide-y divide-linha">
              {arquivo.versoes.map((v) => {
                const atual = v.numero === arquivo.versaoAtual;
                const exibida = v.numero === versaoExibida;
                return (
                  <li key={v.numero} className={`flex flex-col gap-2 py-3 ${exibida ? "border-l-4 border-sinal pl-3" : ""}`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-lg">v{v.numero}</span>
                      {atual && <span className="bg-tinta px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-papel">Atual</span>}
                    </div>
                    <p className="text-xs text-tinta-suave">
                      {formatarDataHora.format(new Date(v.criadoEm))} · {v.enviadoPor} · {formatarTamanho(v.tamanho)}
                    </p>
                    <p className="truncate font-mono text-[11px] text-tinta-suave" title={v.hashSha256}>
                      {v.nomeOriginal} · {v.hashSha256.slice(0, 10)}
                    </p>
                    {!atual && (
                      <div className="flex flex-wrap gap-2">
                        {!exibida && (
                          <Link
                            href={`/arquivos/${id}?versao=${v.numero}`}
                            className="inline-flex h-8 items-center border border-tinta/70 px-3 text-xs font-medium hover:bg-tinta hover:text-papel"
                          >
                            Visualizar
                          </Link>
                        )}
                        {arquivo.podeEditar && (
                          <BotaoAcao acao={restaurarVersaoAction.bind(null, id, v.numero)} confirmar={`Restaurar a versão ${v.numero}? Ela será publicada como nova versão.`}>
                            Restaurar
                          </BotaoAcao>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          {arquivo.podeEditar && (
            <section aria-labelledby="titulo-nova-versao">
              <h2 id="titulo-nova-versao" className="mb-3 border-b-2 border-tinta pb-2 font-semibold">
                Nova versão
              </h2>
              <FormularioNovaVersao acao={enviarNovaVersaoAction.bind(null, id)} />
            </section>
          )}

          {arquivo.visibilidade === "privado" && (
            <section aria-labelledby="titulo-acesso">
              <h2 id="titulo-acesso" className="mb-3 border-b-2 border-tinta pb-2 font-semibold">
                Acesso
              </h2>
              <ul className="space-y-1 text-sm">
                <li>
                  {arquivo.dono.nome} <span className="text-tinta-suave">(dono)</span>
                </li>
                {arquivo.compartilhadoCom.map((u) => (
                  <li key={u.id}>{u.nome}</li>
                ))}
                <li className="text-tinta-suave">+ administradores</li>
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
