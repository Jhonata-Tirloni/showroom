import { Rotulo } from "@/components/ui";

export const metadata = { title: "Galeria — Showroom" };

// O envio e a listagem de arquivos chegam nas fases 3–4.
export default function PaginaGaleria() {
  return (
    <section aria-labelledby="titulo-galeria">
      <Rotulo>Galeria</Rotulo>
      <h1 id="titulo-galeria" className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
        Arquivos HTML
      </h1>
      <div className="mt-12 border-2 border-dashed border-linha px-6 py-16 text-center">
        <p className="text-lg font-medium">Nenhum arquivo publicado ainda.</p>
        <p className="mt-2 text-sm text-tinta-suave">O envio de arquivos será habilitado na próxima etapa.</p>
      </div>
    </section>
  );
}
