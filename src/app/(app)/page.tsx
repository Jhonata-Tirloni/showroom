import Link from "next/link";
import { ItemArquivo } from "@/components/arquivos/ItemArquivo";
import { ehTag, ESTILO_TAG } from "@/components/arquivos/tags";
import { Rotulo } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterServicos } from "@/lib/servicos";
import { TAGS, type FiltrosGaleria, type ResumoArquivo, type Tag } from "@/types/arquivo";

export const metadata = { title: "Galeria — Showroom" };

interface PaginaGaleriaProps {
  searchParams: Promise<{ tag?: string; busca?: string; escopo?: string }>;
}

/** Monta a URL da galeria preservando os filtros atuais. */
function urlCom(atual: FiltrosGaleria, mudanca: Partial<FiltrosGaleria>): string {
  const f = { ...atual, ...mudanca };
  const p = new URLSearchParams();
  if (f.tag) p.set("tag", f.tag);
  if (f.busca) p.set("busca", f.busca);
  if (f.escopo === "meus") p.set("escopo", "meus");
  const qs = p.toString();
  return qs ? `/?${qs}` : "/";
}

export default async function PaginaGaleria({ searchParams }: PaginaGaleriaProps) {
  const ator = await exigirUsuario();
  const sp = await searchParams;
  const filtros: FiltrosGaleria = {
    tag: ehTag(sp.tag) ? sp.tag : undefined,
    busca: sp.busca?.slice(0, 100) || undefined,
    escopo: sp.escopo === "meus" ? "meus" : "todos",
  };

  const { arquivos } = await obterServicos();
  const [lista, contagem] = await Promise.all([arquivos.listarVisiveis(ator, filtros), arquivos.contarPorTag(ator)]);
  const total = TAGS.reduce((s, t) => s + contagem[t], 0);
  const grupos = filtros.tag ? [] : TAGS.map((t) => [t, lista.filter((a) => a.tag === t)] as const).filter(([, itens]) => itens.length > 0);

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Rotulo>Galeria · {total} Página(s)</Rotulo>
        </div>
        <Link
          href="/arquivos/novo"
          className="inline-flex h-11 items-center gap-2 bg-tinta px-5 text-sm font-medium text-papel transition-colors hover:bg-sinal"
        >
          + Enviar arquivo
        </Link>
      </header>

      <nav aria-label="Filtrar por tag" className="flex flex-wrap gap-2">
        <FiltroTag href={urlCom(filtros, { tag: undefined })} ativo={!filtros.tag} rotulo="Todas" quantidade={total} classeAtiva="border-tinta bg-tinta/[0.06]" />
        {TAGS.map((t) => (
          <FiltroTag
            key={t}
            href={urlCom(filtros, { tag: t })}
            ativo={filtros.tag === t}
            rotulo={t}
            quantidade={contagem[t]}
            ponto={ESTILO_TAG[t].fundo}
            classeAtiva={ESTILO_TAG[t].filtroAtivo}
          />
        ))}
      </nav>

      <form action="/" className="flex flex-wrap items-end gap-4">
        {filtros.tag && <input type="hidden" name="tag" value={filtros.tag} />}
        {filtros.escopo === "meus" && <input type="hidden" name="escopo" value="meus" />}
        <label className="flex min-w-64 flex-1 flex-col gap-1.5">
          <Rotulo>Buscar</Rotulo>
          <input
            type="search"
            name="busca"
            defaultValue={filtros.busca}
            placeholder="Título ou descrição"
            className="h-11 border-b-2 border-linha bg-transparent outline-none focus:border-tinta"
          />
        </label>
        <div role="group" aria-label="Escopo" className="flex rounded-full border border-linha bg-superficie p-1 text-sm">
          {(
            [
              ["todos", "Todos"],
              ["meus", "Meus"],
            ] as const
          ).map(([escopo, rotulo]) => {
            const ativo = (filtros.escopo === "meus") === (escopo === "meus");
            return (
              <Link
                key={escopo}
                href={urlCom(filtros, { escopo })}
                aria-current={ativo ? "page" : undefined}
                className={`inline-flex h-8 items-center rounded-full px-4 font-medium transition-colors ${ativo ? "bg-tinta text-papel" : "text-tinta-suave hover:text-tinta"}`}
              >
                {rotulo}
              </Link>
            );
          })}
        </div>
      </form>

      {lista.length === 0 ? (
        <Vazio filtrando={Boolean(filtros.tag || filtros.busca || filtros.escopo === "meus")} />
      ) : filtros.tag ? (
        <ListaArquivos arquivos={lista} mostrarTag={false} />
      ) : (
        grupos.map(([tag, itens]) => <Grupo key={tag} tag={tag} arquivos={itens} />)
      )}
    </div>
  );
}

interface FiltroTagProps {
  href: string;
  ativo: boolean;
  rotulo: string;
  quantidade: number;
  /** Classe da cor do ponto (ausente em "Todas"). */
  ponto?: string;
  classeAtiva: string;
}

function FiltroTag({ href, ativo, rotulo, quantidade, ponto, classeAtiva }: FiltroTagProps) {
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${ativo ? classeAtiva : "border-linha bg-superficie hover:border-tinta/40"}`}
    >
      {ponto && <span aria-hidden className={`size-2 rounded-full ${ponto}`} />}
      {rotulo}
      <span className="rounded-full bg-tinta/[0.07] px-1.5 font-mono text-xs tabular-nums text-tinta-suave"> {quantidade}</span>
    </Link>
  );
}

function ListaArquivos({ arquivos, mostrarTag }: { arquivos: ResumoArquivo[]; mostrarTag: boolean }) {
  return (
    <ul className="flex flex-col gap-3">
      {arquivos.map((a) => (
        <ItemArquivo key={a.id} arquivo={a} mostrarTag={mostrarTag} />
      ))}
    </ul>
  );
}

function Grupo({ tag, arquivos }: { tag: Tag; arquivos: ResumoArquivo[] }) {
  const e = ESTILO_TAG[tag];
  return (
    <section aria-labelledby={`grupo-${tag}`} className="grid gap-4 lg:grid-cols-[200px_1fr] lg:gap-8">
      <header className="lg:sticky lg:top-24 lg:self-start">
        <p className={`font-mono text-sm ${e.texto}`}>{e.indice}</p>
        <h2 id={`grupo-${tag}`} className="text-2xl font-semibold tracking-tight">
          {tag}
        </h2>
        <p className="mt-1 text-sm text-tinta-suave">{e.descricao}</p>
      </header>
      <ListaArquivos arquivos={arquivos} mostrarTag={false} />
    </section>
  );
}

function Vazio({ filtrando }: { filtrando: boolean }) {
  return (
    <div className="border-2 border-dashed border-linha px-6 py-16 text-center">
      <p className="text-lg font-medium">{filtrando ? "Nenhum arquivo encontrado com esses filtros." : "Nenhum arquivo publicado ainda."}</p>
      <p className="mt-2 text-sm text-tinta-suave">
        {filtrando ? (
          <Link href="/" className="underline underline-offset-4 hover:text-tinta">
            Limpar filtros
          </Link>
        ) : (
          "Envie o primeiro arquivo HTML da equipe."
        )}
      </p>
    </div>
  );
}
