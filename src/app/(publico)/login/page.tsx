import { redirect } from "next/navigation";
import { FormularioLogin } from "@/components/autenticacao/FormularioLogin";
import { MolduraAutenticacao } from "@/components/autenticacao/MolduraAutenticacao";
import { obterUsuarioAtual } from "@/lib/auth";
import { obterDb } from "@/lib/db";
import { criarUsuarioService } from "@/services/usuarioService";

// Depende do estado do banco a cada requisição; nunca pré-renderizar.
export const dynamic = "force-dynamic";

export const metadata = { title: "Entrar — Showroom" };

export default async function PaginaLogin() {
  if (await criarUsuarioService(await obterDb()).precisaInstalar()) redirect("/instalacao");
  if (await obterUsuarioAtual()) redirect("/");
  return (
    <MolduraAutenticacao indice="01" subtitulo="Acesso" titulo="Entrar na galeria">
      <FormularioLogin />
    </MolduraAutenticacao>
  );
}
