import { TAGS, type Tag } from "@/types/arquivo";

interface EstiloTag {
  indice: string;
  descricao: string;
  texto: string;
  fundo: string;
  borda: string;
  /** Classe literal (o Tailwind não detecta classes montadas em tempo de execução). */
  bordaSelecionada: string;
}

/** Cada tag tem cor semântica própria (tokens em globals.css) e um índice fixo. */
export const ESTILO_TAG: Record<Tag, EstiloTag> = {
  Dados: { indice: "01", descricao: "Painéis, relatórios e indicadores", texto: "text-tag-dados", fundo: "bg-tag-dados", borda: "border-tag-dados", bordaSelecionada: "has-[:checked]:border-tag-dados" },
  Simuladores: { indice: "02", descricao: "Calculadoras e simulações interativas", texto: "text-tag-simuladores", fundo: "bg-tag-simuladores", borda: "border-tag-simuladores", bordaSelecionada: "has-[:checked]:border-tag-simuladores" },
  Descritivos: { indice: "03", descricao: "Documentação, guias e apresentações", texto: "text-tag-descritivos", fundo: "bg-tag-descritivos", borda: "border-tag-descritivos", bordaSelecionada: "has-[:checked]:border-tag-descritivos" },
  Outros: { indice: "04", descricao: "Tudo o que não se encaixa acima", texto: "text-tag-outros", fundo: "bg-tag-outros", borda: "border-tag-outros", bordaSelecionada: "has-[:checked]:border-tag-outros" },
};

export function ehTag(valor: unknown): valor is Tag {
  return typeof valor === "string" && (TAGS as readonly string[]).includes(valor);
}
