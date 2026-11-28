import { redirect } from "next/navigation";
import { FormularioInstalacao } from "@/components/autenticacao/FormularioInstalacao";
import { MolduraAutenticacao } from "@/components/autenticacao/MolduraAutenticacao";
import { obterDb } from "@/lib/db";
import { criarUsuarioService } from "@/services/usuarioService";

// Depende do estado do banco a cada requisição; nunca pré-renderizar.
export const dynamic = "force-dynamic";

export const metadata = { title: "Instalação — Showroom" };

export default async function PaginaInstalacao() {
  if (!(await criarUsuarioService(await obterDb()).precisaInstalar())) redirect("/login");
  return (
    <MolduraAutenticacao indice="00" subtitulo="Primeira execução" titulo="Crie o administrador">
      <p className="-mt-6 mb-8 text-sm text-tinta-suave">
        Esta tela aparece apenas uma vez. O administrador poderá cadastrar os demais usuários.
      </p>
      <FormularioInstalacao />
    </MolduraAutenticacao>
  );
}
