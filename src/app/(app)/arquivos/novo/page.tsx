import Link from "next/link";
import { enviarArquivoAction } from "@/actions/arquivos";
import { FormularioArquivo } from "@/components/arquivos/FormularioArquivo";
import { Rotulo } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { obterServicos } from "@/lib/servicos";

export const metadata = { title: "Enviar arquivo — Showroom" };

export default async function PaginaNovoArquivo() {
  const ator = await exigirUsuario();
  const usuarios = await (await obterServicos()).usuarios.listarParaCompartilhar(ator);
  return (
    <div className="max-w-4xl">
      <Link href="/" className="font-mono text-xs uppercase tracking-[0.14em] text-tinta-suave hover:text-tinta">
        ← Galeria
      </Link>
      <Rotulo>
        <span className="mt-6 block">Novo envio</span>
      </Rotulo>
      <h1 className="mt-2 mb-10 text-4xl font-semibold tracking-tight sm:text-5xl">Enviar arquivo HTML</h1>
      <FormularioArquivo acao={enviarArquivoAction} usuarios={usuarios} />
    </div>
  );
}
