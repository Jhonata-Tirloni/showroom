import Link from "next/link";
import { expurgarArquivoAction, restaurarExcluidoAction } from "@/actions/arquivos";
import { SeloTag, SeloVisibilidade } from "@/components/arquivos/SeloTag";
import { Rotulo } from "@/components/ui";
import { BotaoAcao } from "@/components/ui/BotaoAcao";
import { exigirAdmin } from "@/lib/auth";
import { obterServicos } from "@/lib/servicos";
import type { FiltrosAdmin } from "@/types/arquivo";

export const metadata = { title: "Todos os arquivos — Showroom" };

const SITUACOES = [
  ["ativos", "Ativos"],
  ["excluidos", "Excluídos"],
  ["todos", "Todos"],
] as const;

const formatarData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });

interface PaginaAdminArquivosProps {
  searchParams: Promise<{ situacao?: string; busca?: string }>;
}

export default async function PaginaAdminArquivos({ searchParams }: PaginaAdminArquivosProps) {
  const ator = await exigirAdmin();
  const sp = await searchParams;
  const situacao: NonNullable<FiltrosAdmin["situacao"]> = SITUACOES.some(([s]) => s === sp.situacao) ? (sp.situacao as NonNullable<FiltrosAdmin["situacao"]>) : "ativos";
  const busca = sp.busca?.slice(0, 100) || undefined;
  const lista = await (await obterServicos()).arquivos.listarParaAdmin(ator, { situacao, busca });
  const url = (s: string): string => `/admin/arquivos?situacao=${s}${busca ? `&busca=${encodeURIComponent(busca)}` : ""}`;

  return (
    <div className="flex flex-col gap-8">
      <header>
        <Rotulo>Administração</Rotulo>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Todos os arquivos</h1>
          <p className="font-mono text-sm text-tinta-suave">{lista.length} resultado(s)</p>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-tinta-suave">Inclui arquivos privados de todos os usuários. Arquivos excluídos podem ser restaurados ou removidos definitivamente.</p>
      </header>

      <div className="flex flex-wrap items-end gap-4">
        <div role="group" aria-label="Situação" className="flex border border-tinta text-sm">
          {SITUACOES.map(([s, rotulo]) => (
            <Link key={s} href={url(s)} aria-current={situacao === s ? "page" : undefined} className={`px-4 py-2.5 ${situacao === s ? "bg-tinta text-papel" : "hover:bg-superficie"}`}>
              {rotulo}
            </Link>
          ))}
        </div>
        <form action="/admin/arquivos" className="flex flex-1 items-end gap-3">
          <input type="hidden" name="situacao" value={situacao} />
          <input
            type="search"
            name="busca"
            defaultValue={busca}
            placeholder="Buscar por título ou descrição"
            aria-label="Buscar"
            className="h-11 min-w-56 flex-1 border-b-2 border-linha bg-transparent outline-none focus:border-tinta"
          />
        </form>
      </div>

      {lista.length === 0 ? (
        <p className="border-2 border-dashed border-linha px-6 py-12 text-center text-tinta-suave">Nenhum arquivo nesta situação.</p>
      ) : (
        <div className="overflow-x-auto border-y-2 border-tinta">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-linha">
                {["Arquivo", "Tag", "Acesso", "Dono", "Versão", "Atualizado", ""].map((c) => (
                  <th key={c} scope="col" className="py-3 pr-4 font-mono text-[11px] font-normal uppercase tracking-[0.12em] text-tinta-suave">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {lista.map((a) => (
                <tr key={a.id} className={a.excluidoEm ? "bg-superficie/50" : ""}>
                  <td className="max-w-xs py-3 pr-4">
                    <p className="truncate font-medium">{a.titulo}</p>
                    {a.excluidoEm && <p className="font-mono text-[11px] text-sinal">Excluído em {formatarData.format(new Date(a.excluidoEm))}</p>}
                  </td>
                  <td className="py-3 pr-4">
                    <SeloTag tag={a.tag} />
                  </td>
                  <td className="py-3 pr-4">
                    <SeloVisibilidade visibilidade={a.visibilidade} />
                  </td>
                  <td className="py-3 pr-4">{a.dono.nome}</td>
                  <td className="py-3 pr-4 font-mono">v{a.versaoAtual}</td>
                  <td className="py-3 pr-4 font-mono text-xs">{formatarData.format(new Date(a.atualizadoEm))}</td>
                  <td className="py-3">
                    <div className="flex justify-end gap-2">
                      {a.excluidoEm ? (
                        <>
                          <BotaoAcao acao={restaurarExcluidoAction.bind(null, a.id)}>Restaurar</BotaoAcao>
                          <BotaoAcao
                            variante="perigo"
                            acao={expurgarArquivoAction.bind(null, a.id)}
                            confirmar={`Remover "${a.titulo}" definitivamente? Todas as versões serão apagadas. Esta ação não pode ser desfeita.`}
                          >
                            Remover
                          </BotaoAcao>
                        </>
                      ) : (
                        <Link href={`/arquivos/${a.id}`} className="inline-flex h-8 items-center border border-tinta/70 px-3 text-xs font-medium hover:bg-tinta hover:text-papel">
                          Abrir
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
