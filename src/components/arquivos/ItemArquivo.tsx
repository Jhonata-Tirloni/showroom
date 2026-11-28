import Link from "next/link";
import type { ResumoArquivo } from "@/types/arquivo";
import { SeloTag, SeloVisibilidade } from "./SeloTag";
import { ESTILO_TAG } from "./tags";

const formatarData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });

export function ItemArquivo({ arquivo, mostrarTag }: { arquivo: ResumoArquivo; mostrarTag: boolean }) {
  return (
    <li>
      <Link
        href={`/arquivos/${arquivo.id}`}
        className={`group grid gap-2 border-l-4 ${ESTILO_TAG[arquivo.tag].borda} bg-superficie py-5 pl-5 pr-4 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-tinta)] sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6`}
      >
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-3">
            {mostrarTag && <SeloTag tag={arquivo.tag} />}
            <SeloVisibilidade visibilidade={arquivo.visibilidade} />
          </div>
          <h3 className="truncate text-xl font-semibold tracking-tight">{arquivo.titulo}</h3>
          {arquivo.descricao && <p className="mt-1 line-clamp-2 text-sm text-tinta-suave">{arquivo.descricao}</p>}
        </div>
        <div className="flex items-center gap-5 font-mono text-xs text-tinta-suave sm:flex-col sm:items-end sm:gap-1">
          <span>{arquivo.dono.nome}</span>
          <span>
            v{arquivo.versaoAtual} · {formatarData.format(new Date(arquivo.atualizadoEm))}
          </span>
          <span aria-hidden className="hidden text-lg text-tinta transition-transform group-hover:translate-x-1 sm:block">
            →
          </span>
        </div>
      </Link>
    </li>
  );
}
