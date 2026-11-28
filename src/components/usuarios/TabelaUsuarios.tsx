"use client";

import { useState, useTransition } from "react";
import type { EstadoAcao } from "@/actions/estado";
import { alterarPapelAction, definirAtivoAction, redefinirSenhaAction } from "@/actions/usuarios";
import { Alerta, Botao } from "@/components/ui";
import type { Usuario } from "@/types/usuario";

interface TabelaUsuariosProps {
  usuarios: Usuario[];
  idAtor: string;
}

const formatarData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });

export function TabelaUsuarios({ usuarios, idAtor }: TabelaUsuariosProps) {
  const [feedback, setFeedback] = useState<EstadoAcao>({});
  const [pendente, iniciar] = useTransition();

  function executar(acao: () => Promise<EstadoAcao>): void {
    iniciar(async () => setFeedback(await acao()));
  }

  function redefinirSenha(u: Usuario): void {
    const nova = window.prompt(`Nova senha para ${u.nome} (mín. 8 caracteres):`);
    if (nova) executar(() => redefinirSenhaAction(u.id, nova));
  }

  return (
    <div className="mt-8">
      <div aria-live="polite" className="mb-4 empty:mb-0">
        {feedback.erro && <Alerta tipo="erro">{feedback.erro}</Alerta>}
        {feedback.sucesso && <Alerta tipo="sucesso">{feedback.sucesso}</Alerta>}
      </div>
      <ul className="divide-y divide-linha border-y-2 border-tinta" aria-busy={pendente}>
        {usuarios.map((u) => {
          const ehVoce = u.id === idAtor;
          return (
            <li key={u.id} className={`grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center ${u.ativo ? "" : "opacity-55"}`}>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  <span className="truncate">{u.nome}</span>
                  {u.papel === "admin" && <span className="bg-tinta px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-papel">Admin</span>}
                  {!u.ativo && <span className="border border-sinal px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-sinal">Inativo</span>}
                  {ehVoce && <span className="font-mono text-[10px] uppercase tracking-wider text-tinta-suave">(você)</span>}
                </p>
                <p className="truncate text-sm text-tinta-suave">
                  {u.email} · desde {formatarData.format(new Date(u.criadoEm))}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Botao
                  variante="secundario"
                  compacto
                  disabled={pendente}
                  onClick={() => executar(() => alterarPapelAction(u.id, u.papel === "admin" ? "usuario" : "admin"))}
                >
                  {u.papel === "admin" ? "Tornar usuário" : "Tornar admin"}
                </Botao>
                <Botao variante="secundario" compacto disabled={pendente} onClick={() => redefinirSenha(u)}>
                  Redefinir senha
                </Botao>
                {!ehVoce && (
                  <Botao
                    variante={u.ativo ? "perigo" : "secundario"}
                    compacto
                    disabled={pendente}
                    onClick={() => executar(() => definirAtivoAction(u.id, !u.ativo))}
                  >
                    {u.ativo ? "Desativar" : "Reativar"}
                  </Botao>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
