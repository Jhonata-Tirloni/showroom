"use client";

import { useState, type ChangeEvent } from "react";
import type { EstadoAcao } from "@/actions/estado";
import { useFormularioAcao } from "@/components/ui/useFormularioAcao";
import { Alerta, Botao, Campo, Rotulo } from "@/components/ui";
import { TAGS, type DetalheArquivo, type Tag, type UsuarioResumo, type Visibilidade } from "@/types/arquivo";
import { SeletorUsuarios } from "./SeletorUsuarios";
import { ESTILO_TAG } from "./tags";

const LIMITE_BYTES = 10 * 1024 * 1024;

interface FormularioArquivoProps {
  acao: (anterior: EstadoAcao, form: FormData) => Promise<EstadoAcao>;
  usuarios: UsuarioResumo[];
  /** Ausente = novo envio (exige arquivo). Presente = edição dos dados. */
  inicial?: DetalheArquivo;
}

export function FormularioArquivo({ acao, usuarios, inicial }: FormularioArquivoProps) {
  const { estado, pendente, acao: enviar, aoEnviar } = useFormularioAcao(acao);
  const [visibilidade, setVisibilidade] = useState<Visibilidade>(inicial?.visibilidade ?? "publico");
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [tag, setTag] = useState<Tag | undefined>(inicial?.tag);
  const [nomeArquivo, setNomeArquivo] = useState<string>();
  const [erroLocal, setErroLocal] = useState<string>();
  const novo = !inicial;

  function aoEscolherArquivo(e: ChangeEvent<HTMLInputElement>): void {
    const f = e.target.files?.[0];
    setErroLocal(undefined);
    setNomeArquivo(f?.name);
    if (!f) return;
    if (f.size > LIMITE_BYTES) {
      setErroLocal("O arquivo deve ter no máximo 10 MB.");
      e.target.value = "";
      setNomeArquivo(undefined);
      return;
    }
    if (!titulo) setTitulo(f.name.replace(/\.html?$/i, "").replace(/[-_]+/g, " "));
  }

  const erro = erroLocal ?? estado.erro;

  return (
    <form action={enviar} onSubmit={aoEnviar} className="flex flex-col gap-10">
      {erro && <Alerta tipo="erro">{erro}</Alerta>}

      {novo && (
        <label className="group flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-tinta/40 bg-superficie px-6 py-12 text-center transition-colors hover:border-tinta has-[:focus-visible]:border-sinal">
          <span className="text-4xl font-semibold tracking-tight transition-transform group-hover:-translate-y-0.5">{nomeArquivo ?? "Escolha o arquivo .html"}</span>
          <span className="text-sm text-tinta-suave">{nomeArquivo ? "Clique para trocar" : "Clique para selecionar · até 10 MB"}</span>
          <input type="file" name="arquivo" accept=".html,.htm,text/html" required onChange={aoEscolherArquivo} className="sr-only" />
        </label>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <Campo rotulo="Título" name="titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={150} required />
        <Campo rotulo="Descrição (opcional)" name="descricao" defaultValue={inicial?.descricao ?? ""} maxLength={1000} />
      </div>

      <fieldset>
        <legend className="mb-3">
          <Rotulo>Tag · obrigatória</Rotulo>
        </legend>
        <div className="flex flex-wrap gap-2" aria-describedby="ajuda-tag">
          {TAGS.map((t) => {
            const e = ESTILO_TAG[t];
            return (
              <label
                key={t}
                className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-linha bg-superficie px-4 text-sm font-medium transition-colors hover:border-tinta/40 ${e.bordaSelecionada} ${e.fundoSelecionado} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sinal`}
              >
                <input
                  type="radio"
                  name="tag"
                  value={t}
                  defaultChecked={inicial?.tag === t}
                  onChange={() => setTag(t)}
                  required
                  className="sr-only"
                />
                <span aria-hidden className={`size-2 rounded-full ${e.fundo}`} />
                {t}
              </label>
            );
          })}
        </div>
        <p id="ajuda-tag" className="mt-2 text-xs text-tinta-suave">
          {tag ? ESTILO_TAG[tag].descricao : "Escolha a categoria que melhor descreve o arquivo."}
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3">
          <Rotulo>Visibilidade</Rotulo>
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["publico", "Público", "Todos os usuários da galeria podem ver."],
              ["privado", "Privado", "Apenas você, as pessoas escolhidas e os administradores."],
            ] as const
          ).map(([valor, rotulo, ajuda]) => (
            <label
              key={valor}
              className="flex cursor-pointer items-start gap-3 border-2 border-linha bg-superficie p-4 transition-colors has-[:checked]:border-tinta has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-sinal"
            >
              <input
                type="radio"
                name="visibilidade"
                value={valor}
                checked={visibilidade === valor}
                onChange={() => setVisibilidade(valor)}
                className="mt-1 size-4 accent-[var(--color-tinta)]"
              />
              <span>
                <span className="block font-semibold">{rotulo}</span>
                <span className="block text-sm text-tinta-suave">{ajuda}</span>
              </span>
            </label>
          ))}
        </div>
        {visibilidade === "privado" && <SeletorUsuarios usuarios={usuarios} selecionadosIniciais={inicial?.compartilhadoCom.map((u) => u.id) ?? []} />}
      </fieldset>

      <div className="flex items-center gap-4 border-t-2 border-tinta pt-6">
        <Botao type="submit" disabled={pendente}>
          {pendente ? "Salvando…" : novo ? "Publicar arquivo" : "Salvar alterações"}
        </Botao>
        <span className="text-sm text-tinta-suave">{novo ? "Será publicado como versão 1." : "Alterar dados não cria nova versão."}</span>
      </div>
    </form>
  );
}
