import { Rotulo } from "@/components/ui";
import { FormularioNovoUsuario } from "@/components/usuarios/FormularioNovoUsuario";
import { TabelaUsuarios } from "@/components/usuarios/TabelaUsuarios";
import { exigirAdmin } from "@/lib/auth";
import { obterDb } from "@/lib/db";
import { criarUsuarioService } from "@/services/usuarioService";

export const metadata = { title: "Usuários — Showroom" };

export default async function PaginaUsuarios() {
  const ator = await exigirAdmin();
  const usuarios = await criarUsuarioService(await obterDb()).listarUsuarios(ator);
  const ativos = usuarios.filter((u) => u.ativo).length;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_320px]">
      <section aria-labelledby="titulo-usuarios">
        <Rotulo>Administração</Rotulo>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h1 id="titulo-usuarios" className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Usuários
          </h1>
          <p className="font-mono text-sm text-tinta-suave">
            {ativos} ativos / {usuarios.length} total
          </p>
        </div>
        <TabelaUsuarios usuarios={usuarios} idAtor={ator.id} />
      </section>

      <aside aria-labelledby="titulo-novo-usuario" className="h-fit border border-linha bg-superficie p-6 shadow-[6px_6px_0_0_var(--color-tinta)]">
        <h2 id="titulo-novo-usuario" className="text-xl font-semibold tracking-tight">
          Novo usuário
        </h2>
        <p className="mt-1 text-sm text-tinta-suave">A pessoa poderá entrar imediatamente.</p>
        <div className="mt-6">
          <FormularioNovoUsuario />
        </div>
      </aside>
    </div>
  );
}
