"use client";

import { useMemo, useState } from "react";
import { Rotulo } from "@/components/ui";
import type { UsuarioResumo } from "@/types/arquivo";

interface SeletorUsuariosProps {
  usuarios: UsuarioResumo[];
  selecionadosIniciais: string[];
}

/** Lista pesquisável de pessoas; os marcados são enviados como `compartilhadoCom`. */
export function SeletorUsuarios({ usuarios, selecionadosIniciais }: SeletorUsuariosProps) {
  const [selecionados, setSelecionados] = useState<ReadonlySet<string>>(new Set(selecionadosIniciais));
  const [filtro, setFiltro] = useState("");

  const visiveis = useMemo(() => {
    const f = filtro.trim().toLowerCase();
    return f ? usuarios.filter((u) => `${u.nome} ${u.email}`.toLowerCase().includes(f)) : usuarios;
  }, [filtro, usuarios]);

  function alternar(id: string): void {
    setSelecionados((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  return (
    <fieldset className="border border-linha bg-papel p-4">
      <legend className="px-1">
        <Rotulo>Quem pode acessar · {selecionados.size} selecionado(s)</Rotulo>
      </legend>
      <input
        type="search"
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
        placeholder="Buscar por nome ou e-mail"
        aria-label="Buscar pessoas"
        className="mb-3 h-10 w-full border-b-2 border-linha bg-transparent text-sm outline-none focus:border-tinta"
      />
      {usuarios.length === 0 ? (
        <p className="text-sm text-tinta-suave">Não há outros usuários ativos. Apenas você e os administradores terão acesso.</p>
      ) : (
        <ul className="max-h-56 space-y-1 overflow-y-auto">
          {visiveis.map((u) => (
            <li key={u.id}>
              <label className="flex cursor-pointer items-center gap-3 px-2 py-1.5 transition-colors hover:bg-superficie has-[:checked]:bg-superficie">
                <input
                  type="checkbox"
                  name="compartilhadoCom"
                  value={u.id}
                  checked={selecionados.has(u.id)}
                  onChange={() => alternar(u.id)}
                  className="size-4 accent-[var(--color-tinta)]"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{u.nome}</span>
                  <span className="block truncate text-xs text-tinta-suave">{u.email}</span>
                </span>
              </label>
            </li>
          ))}
          {visiveis.length === 0 && <li className="px-2 text-sm text-tinta-suave">Ninguém encontrado.</li>}
        </ul>
      )}
      {/* Mantém selecionados ocultos pelo filtro no envio do formulário. */}
      {[...selecionados]
        .filter((id) => !visiveis.some((u) => u.id === id))
        .map((id) => (
          <input key={id} type="hidden" name="compartilhadoCom" value={id} />
        ))}
    </fieldset>
  );
}
