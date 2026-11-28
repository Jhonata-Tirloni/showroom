import { FormularioConfiguracao } from "@/components/configuracao/FormularioConfiguracao";
import { Rotulo } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { obterServicos } from "@/lib/servicos";

export const metadata = { title: "Configurações — Showroom" };

const NOMES = { sqlite: "SQLite", postgres: "PostgreSQL", banco: "Mesmo banco de dados", mongodb: "MongoDB" } as const;

export default async function PaginaConfiguracoes() {
  const ator = await exigirAdmin();
  const resumo = (await obterServicos()).configuracao.obterResumo(ator);

  return (
    <div className="flex max-w-5xl flex-col gap-10">
      <header>
        <Rotulo>Administração</Rotulo>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">Configurações</h1>
        <p className="mt-2 max-w-2xl text-sm text-tinta-suave">
          Escolha onde ficam os dados (usuários, permissões, histórico) e o conteúdo dos arquivos HTML.
        </p>
      </header>

      <section aria-label="Configuração atual" className="grid gap-px border-2 border-tinta bg-tinta sm:grid-cols-2">
        {[
          ["Dados", NOMES[resumo.dados.provedor], resumo.dados.descricao],
          ["Arquivos", NOMES[resumo.arquivos.provedor], resumo.arquivos.provedor === "mongodb" ? resumo.arquivos.descricao : "Tabela de conteúdos do banco acima"],
        ].map(([rotulo, nome, descricao]) => (
          <div key={rotulo} className="min-w-0 bg-superficie p-5">
            <Rotulo>{rotulo} · em uso</Rotulo>
            <p className="mt-2 text-2xl font-semibold tracking-tight">{nome}</p>
            <p className="mt-1 truncate font-mono text-xs text-tinta-suave" title={descricao}>
              {descricao}
            </p>
          </div>
        ))}
      </section>

      {resumo.variaveisAmbiente.length > 0 && (
        <p role="note" className="border-l-4 border-sinal bg-superficie px-4 py-3 text-sm">
          As variáveis de ambiente <strong className="font-mono">{resumo.variaveisAmbiente.join(", ")}</strong> estão definidas e têm prioridade sobre esta tela ao reiniciar o servidor.
        </p>
      )}

      <details className="border border-linha bg-superficie px-5 py-4 text-sm open:pb-5">
        <summary className="cursor-pointer font-semibold">Como funciona a troca</summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-tinta-suave">
          <li>
            <strong className="text-tinta">Destino vazio:</strong> todos os usuários, arquivos, versões, permissões e auditoria são copiados (com os mesmos ids). Ninguém precisa entrar de novo.
          </li>
          <li>
            <strong className="text-tinta">Destino com dados:</strong> a aplicação apenas passa a usá-lo, sem copiar nada.
          </li>
          <li>
            <strong className="text-tinta">Só o armazenamento mudou:</strong> o conteúdo de cada versão é copiado para o novo local.
          </li>
          <li>Nada é apagado da origem. As tabelas são criadas automaticamente no destino.</li>
        </ul>
      </details>

      <FormularioConfiguracao resumo={resumo} />
    </div>
  );
}
