import type { Tag, Visibilidade } from "@/types/arquivo";
import { ESTILO_TAG } from "./tags";

export function SeloTag({ tag }: { tag: Tag }) {
  const e = ESTILO_TAG[tag];
  return (
    <span className={`inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] ${e.texto}`}>
      <span aria-hidden className={`size-2 ${e.fundo}`} />
      {tag}
    </span>
  );
}

export function SeloVisibilidade({ visibilidade }: { visibilidade: Visibilidade }) {
  return visibilidade === "privado" ? (
    <span className="border border-tinta px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider">Privado</span>
  ) : (
    <span className="px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-tinta-suave">Público</span>
  );
}
