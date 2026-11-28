"use client";

import { useActionState, useState, type ReactNode } from "react";
import { aplicarConfiguracaoAction, testarConfiguracaoAction } from "@/actions/configuracao";
import { ESTADO_INICIAL } from "@/actions/estado";
import { Alerta, Botao, Campo, Rotulo } from "@/components/ui";
import type { ResumoConfiguracao } from "@/services/configuracaoService";

type ProvedorDados = ResumoConfiguracao["dados"]["provedor"];
type ProvedorArquivos = ResumoConfiguracao["arquivos"]["provedor"];

interface OpcaoProps {
  name: string;
  valor: string;
  marcado: boolean;
  aoMarcar: () => void;
  titulo: string;
  ajuda: string;
}

function Opcao({ name, valor, marcado, aoMarcar, titulo, ajuda }: OpcaoProps) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border-2 border-linha bg-superficie p-4 transition-colors has-[:checked]:border-tinta has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-sinal">
      <input type="radio" name={name} value={valor} checked={marcado} onChange={aoMarcar} className="mt-1 size-4 accent-[var(--color-tinta)]" />
      <span>
        <span className="block font-semibold">{titulo}</span>
        <span className="block text-sm text-tinta-suave">{ajuda}</span>
      </span>
    </label>
  );
}

function Bloco({ indice, titulo, children }: { indice: string; titulo: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-4 border-t-2 border-tinta pt-6 lg:grid-cols-[180px_1fr] lg:gap-8">
      <legend className="contents">
        <span className="flex flex-col">
          <span className="font-mono text-sm text-sinal">{indice}</span>
          <span className="text-xl font-semibold tracking-tight">{titulo}</span>
        </span>
      </legend>
      <div className="flex flex-col gap-4">{children}</div>
    </fieldset>
  );
}

export function FormularioConfiguracao({ resumo }: { resumo: ResumoConfiguracao }) {
  const [dados, setDados] = useState<ProvedorDados>(resumo.dados.provedor);
  const [arquivos, setArquivos] = useState<ProvedorArquivos>(resumo.arquivos.provedor);
  const [teste, testar, testando] = useActionState(testarConfiguracaoAction, ESTADO_INICIAL);
  const [aplicacao, aplicar, aplicando] = useActionState(aplicarConfiguracaoAction, ESTADO_INICIAL);
  const ocupado = testando || aplicando;

  const manterAtual = (provedor: string, atual: string): string => (provedor === atual ? "Em branco = manter a URL atual" : "");

  return (
    <form
      className="flex flex-col gap-10"
      onSubmit={(e) => {
        const botao = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (botao?.value === "aplicar" && !window.confirm("Aplicar a nova configuração? Se o destino estiver vazio, todos os dados serão copiados para ele.")) e.preventDefault();
      }}
    >
      <Bloco indice="A" titulo="Dados">
        <div className="grid gap-3 sm:grid-cols-2">
          <Opcao name="dadosProvedor" valor="sqlite" marcado={dados === "sqlite"} aoMarcar={() => setDados("sqlite")} titulo="SQLite (local)" ajuda="Um arquivo .sqlite no servidor. Padrão." />
          <Opcao name="dadosProvedor" valor="postgres" marcado={dados === "postgres"} aoMarcar={() => setDados("postgres")} titulo="PostgreSQL" ajuda="Servidor de banco de dados dedicado." />
        </div>
        {dados === "sqlite" ? (
          <Campo rotulo="Caminho do arquivo" name="sqliteCaminho" placeholder={resumo.dados.provedor === "sqlite" ? resumo.dados.descricao : "data/showroom.sqlite"} />
        ) : (
          <Campo
            rotulo="URL de conexão"
            name="postgresUrl"
            type="password"
            autoComplete="off"
            placeholder={manterAtual("postgres", resumo.dados.provedor) || "postgres://usuario:senha@servidor:5432/banco"}
          />
        )}
      </Bloco>

      <Bloco indice="B" titulo="Arquivos HTML">
        <div className="grid gap-3 sm:grid-cols-2">
          <Opcao name="arquivosProvedor" valor="banco" marcado={arquivos === "banco"} aoMarcar={() => setArquivos("banco")} titulo="Mesmo banco de dados" ajuda="Conteúdo guardado junto com os dados." />
          <Opcao name="arquivosProvedor" valor="mongodb" marcado={arquivos === "mongodb"} aoMarcar={() => setArquivos("mongodb")} titulo="MongoDB (GridFS)" ajuda="Arquivos em um MongoDB separado." />
        </div>
        {arquivos === "mongodb" && (
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <Campo
              rotulo="URL de conexão"
              name="mongoUrl"
              type="password"
              autoComplete="off"
              placeholder={manterAtual("mongodb", resumo.arquivos.provedor) || "mongodb://usuario:senha@servidor:27017"}
            />
            <Campo rotulo="Nome do banco" name="mongoBanco" placeholder="showroom" />
          </div>
        )}
      </Bloco>

      <div className="flex flex-col gap-4 border-t-2 border-tinta pt-6">
        <div aria-live="polite" className="flex flex-col gap-2">
          {teste.erro && <Alerta tipo="erro">{teste.erro}</Alerta>}
          {teste.sucesso && <Alerta tipo="sucesso">{teste.sucesso}</Alerta>}
          {aplicacao.erro && <Alerta tipo="erro">{aplicacao.erro}</Alerta>}
          {aplicacao.sucesso && <Alerta tipo="sucesso">{aplicacao.sucesso}</Alerta>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Botao type="submit" variante="secundario" formAction={testar} value="testar" disabled={ocupado}>
            {testando ? "Testando…" : "Testar conexão"}
          </Botao>
          <Botao type="submit" formAction={aplicar} value="aplicar" disabled={ocupado}>
            {aplicando ? "Aplicando…" : "Salvar e aplicar"}
          </Botao>
        </div>
        <Rotulo>Os dados de origem nunca são apagados — a troca pode ser revertida.</Rotulo>
      </div>
    </form>
  );
}
