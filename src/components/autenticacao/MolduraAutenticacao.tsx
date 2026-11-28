import type { ReactNode } from "react";
import { Rotulo } from "@/components/ui";
import { AlternarTema } from "@/components/ui/AlternarTema";
import { obterTemaEscolhido } from "@/lib/tema";

interface MolduraAutenticacaoProps {
  indice: string;
  titulo: string;
  subtitulo: string;
  children: ReactNode;
}

/** Layout das telas públicas: bloco tipográfico à esquerda, formulário à direita. */
export async function MolduraAutenticacao({ indice, titulo, subtitulo, children }: MolduraAutenticacaoProps) {
  const tema = await obterTemaEscolhido();
  return (
    <main className="grid min-h-dvh md:grid-cols-[1.1fr_1fr]">
      <section aria-label="Showroom" className="relative flex flex-col justify-between overflow-hidden bg-tinta px-6 py-8 text-papel sm:px-12 sm:py-12">
        <Rotulo>
          <span className="text-papel/60">Galeria governada de HTML</span>
        </Rotulo>
        <p aria-hidden className="pointer-events-none absolute -bottom-10 -right-4 select-none font-mono text-[34vw] leading-none text-papel/[0.04] md:text-[22vw]">
          {indice}
        </p>
        <div className="relative my-16 md:my-0">
          <h1 className="text-5xl font-semibold leading-[0.95] tracking-tight sm:text-7xl">
            Show<span className="text-sinal">.</span>
            <br />
            room
          </h1>
          <p className="mt-6 max-w-sm text-papel/70">
            Um único lugar para publicar, versionar e controlar o acesso aos arquivos HTML da equipe.
          </p>
        </div>
        <ul className="relative grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-xs text-papel/50 sm:grid-cols-4">
          <li>01 Dados</li>
          <li>02 Simuladores</li>
          <li>03 Descritivos</li>
          <li>04 Outros</li>
        </ul>
      </section>

      <section aria-labelledby="titulo-formulario" className="relative flex items-center px-6 py-12 sm:px-12">
        <div className="absolute right-6 top-6 sm:right-12">
          <AlternarTema inicial={tema} />
        </div>
        <div className="w-full max-w-sm">
          <Rotulo>{indice} / {subtitulo}</Rotulo>
          <h2 id="titulo-formulario" className="mt-3 text-3xl font-semibold tracking-tight">
            {titulo}
          </h2>
          <div className="mt-10">{children}</div>
        </div>
      </section>
    </main>
  );
}
