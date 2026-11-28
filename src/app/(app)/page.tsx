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
          <Rotulo>Galeria · {total} arquivo(s)</Rotulo>
          <h1 className="mt-2 text-5xl font-semibold leading-none tracking-tight sm:text-6xl">
            Arquivos<span className="text-sinal">.</span>
          </h1>
        </div>
        <Link
          href="/arquivos/novo"
          className="inline-flex h-11 items-center gap-2 bg-tinta px-5 text-sm font-medium text-papel transition-colors hover:bg-sinal"
        >
          + Enviar arquivo
        </Link>
      </header>

      <nav aria-label="Filtrar por tag" className="grid grid-cols-2 border-y-2 border-tinta sm:grid-cols-5">
        <IndiceTag href={urlCom(filtros, { tag: undefined })} ativo={!filtros.tag} indice="00" rotulo="Todas" quantidade={total} />
        {TAGS.map((t) => (
          <IndiceTag
            key={t}
            href={urlCom(filtros, { tag: t })}
            ativo={filtros.tag === t}
            indice={ESTILO_TAG[t].indice}
            rotulo={t}
            quantidade={contagem[t]}
            corIndice={ESTILO_TAG[t].texto}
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
        <div role="group" aria-label="Escopo" className="flex border border-tinta text-sm">
          <Link href={urlCom(filtros, { escopo: "todos" })} className={`px-4 py-2.5 ${filtros.escopo !== "meus" ? "bg-tinta text-papel" : "hover:bg-superficie"}`}>
            Todos
          </Link>
          <Link href={urlCom(filtros, { escopo: "meus" })} className={`px-4 py-2.5 ${filtros.escopo === "meus" ? "bg-tinta text-papel" : "hover:bg-superficie"}`}>
            Meus
          </Link>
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

interface IndiceTagProps {
  href: string;
  ativo: boolean;
  indice: string;
  rotulo: string;
  quantidade: number;
  corIndice?: string;
}

function IndiceTag({ href, ativo, indice, rotulo, quantidade, corIndice = "text-tinta-suave" }: IndiceTagProps) {
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className={`flex flex-col gap-3 border-linha px-4 py-4 transition-colors odd:border-r sm:border-r sm:last:border-r-0 ${ativo ? "bg-tinta text-papel" : "hover:bg-superficie"}`}
    >
      <span className={`font-mono text-xs ${ativo ? "text-papel/60" : corIndice}`}>{indice}</span>
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{rotulo}</span>
        <span className="font-mono text-2xl tabular-nums">{quantidade}</span>
      </span>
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
