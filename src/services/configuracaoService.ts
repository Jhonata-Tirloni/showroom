import path from "node:path";
import { mascararUrl, salvarConfig, validarConfig, variaveisAmbienteAtivas, type ConfigApp } from "@/lib/config";
import { abrirConexao as abrirConexaoPadrao, testarConexao, type Conexao } from "@/lib/conexao";
import type { Db } from "@/lib/db";
import { ErroProibido, ErroValidacao } from "@/lib/erros";
import { criarAuditoriaRepository } from "@/repositories/auditoriaRepository";
import type { ArmazenamentoArquivos } from "@/storage/armazenamento";
import type { BancoDados } from "@/types/banco";
import type { Usuario } from "@/types/usuario";

/** Campos do formulário de configuração (URLs em branco mantêm as atuais). */
export interface EntradaConfiguracao {
  dadosProvedor: string;
  sqliteCaminho?: string;
  postgresUrl?: string;
  arquivosProvedor: string;
  mongoUrl?: string;
  mongoBanco?: string;
}

export interface ResumoConfiguracao {
  dados: { provedor: ConfigApp["dados"]["provedor"]; descricao: string };
  arquivos: { provedor: ConfigApp["arquivos"]["provedor"]; descricao: string };
  variaveisAmbiente: string[];
}

export interface ResultadoAplicacao {
  conexao: Conexao;
  /** true quando o destino estava vazio e recebeu uma cópia de todos os registros. */
  copiouDados: boolean;
  conteudosCopiados: number;
  /** Versões cujo conteúdo não foi encontrado na origem (não copiadas). */
  conteudosAusentes: number;
}

interface Dependencias {
  atual: Conexao;
  caminhoConfig: string;
  abrir?: (config: ConfigApp) => Promise<Conexao>;
}

/** Ordem respeita as chaves estrangeiras. `conteudos` é copiado via armazenamento. */
const TABELAS = ["usuarios", "arquivos", "versoes_arquivo", "permissoes_arquivo", "auditoria"] as const satisfies readonly (keyof BancoDados)[];
const LOTE = 200;
const CAMINHO_SQLITE_PADRAO = "data/showroom.sqlite";

function exigirAdmin(u: Usuario): void {
  if (u.papel !== "admin" || !u.ativo) throw new ErroProibido();
}

const identidadeDados = (c: ConfigApp): string => (c.dados.provedor === "sqlite" ? `sqlite:${path.resolve(c.dados.caminho)}` : `postgres:${c.dados.url}`);

/** Onde os conteúdos realmente ficam: no banco de dados ou em um MongoDB específico. */
const localConteudos = (c: ConfigApp): string => (c.arquivos.provedor === "mongodb" ? `mongodb:${c.arquivos.url}/${c.arquivos.banco}` : `banco:${identidadeDados(c)}`);

async function contarUsuarios(db: Db): Promise<number> {
  const r = await db.selectFrom("usuarios").select((eb) => eb.fn.countAll<number>().as("n")).executeTakeFirstOrThrow();
  return Number(r.n);
}

async function copiarRegistros(origem: Db, destino: Db): Promise<void> {
  await destino.transaction().execute(async (trx) => {
    for (const tabela of TABELAS) {
      const linhas = (await origem.selectFrom(tabela).selectAll().execute()) as Record<string, unknown>[];
      for (let i = 0; i < linhas.length; i += LOTE) {
        await trx
          .insertInto(tabela)
          .values(linhas.slice(i, i + LOTE) as never)
          .execute();
      }
    }
  });
}

/** Copia o conteúdo de cada versão para o novo armazenamento e atualiza a referência. */
async function copiarConteudos(origem: ArmazenamentoArquivos, destino: Conexao): Promise<{ copiados: number; ausentes: number }> {
  const versoes = await destino.db.selectFrom("versoes_arquivo").select(["id", "conteudo_ref"]).execute();
  let copiados = 0;
  let ausentes = 0;
  for (const v of versoes) {
    const bytes = await origem.ler(v.conteudo_ref);
    if (!bytes) {
      ausentes += 1;
      continue;
    }
    const chave = await destino.armazenamento.salvar(bytes);
    await destino.db.updateTable("versoes_arquivo").set({ conteudo_ref: chave }).where("id", "=", v.id).execute();
    copiados += 1;
  }
  return { copiados, ausentes };
}

export function criarConfiguracaoService({ atual, caminhoConfig, abrir = abrirConexaoPadrao }: Dependencias) {
  function resolverEntrada(e: EntradaConfiguracao): ConfigApp {
    const corrente = atual.config;
    const t = (v?: string): string => v?.trim() ?? "";

    let dados: unknown;
    if (e.dadosProvedor === "sqlite") {
      const caminhoAtual = corrente.dados.provedor === "sqlite" ? corrente.dados.caminho : CAMINHO_SQLITE_PADRAO;
      dados = { provedor: "sqlite", caminho: t(e.sqliteCaminho) || caminhoAtual };
    } else if (e.dadosProvedor === "postgres") {
      const url = t(e.postgresUrl) || (corrente.dados.provedor === "postgres" ? corrente.dados.url : "");
      if (!url) throw new ErroValidacao("Informe a URL de conexão do PostgreSQL.");
      dados = { provedor: "postgres", url };
    } else {
      throw new ErroValidacao("Selecione onde guardar os dados: SQLite ou PostgreSQL.");
    }

    let arquivos: unknown;
    if (e.arquivosProvedor === "banco") {
      arquivos = { provedor: "banco" };
    } else if (e.arquivosProvedor === "mongodb") {
      const mongoAtual = corrente.arquivos.provedor === "mongodb" ? corrente.arquivos : null;
      const url = t(e.mongoUrl) || mongoAtual?.url || "";
      if (!url) throw new ErroValidacao("Informe a URL de conexão do MongoDB.");
      arquivos = { provedor: "mongodb", url, banco: t(e.mongoBanco) || mongoAtual?.banco || "showroom" };
    } else {
      throw new ErroValidacao("Selecione onde guardar os arquivos.");
    }

    return validarConfig({ dados, arquivos });
  }

  return {
    resolverEntrada,

    obterResumo(ator: Usuario): ResumoConfiguracao {
      exigirAdmin(ator);
      const { dados, arquivos } = atual.config;
      return {
        dados: { provedor: dados.provedor, descricao: dados.provedor === "sqlite" ? dados.caminho : mascararUrl(dados.url) },
        arquivos: { provedor: arquivos.provedor, descricao: arquivos.provedor === "mongodb" ? `${mascararUrl(arquivos.url)} · ${arquivos.banco}` : "Mesmo banco de dados" },
        variaveisAmbiente: variaveisAmbienteAtivas(),
      };
    },

    async testar(ator: Usuario, entrada: EntradaConfiguracao): Promise<string> {
      exigirAdmin(ator);
      await testarConexao(resolverEntrada(entrada));
      return "Conexão bem-sucedida.";
    },

    /**
     * Abre o novo destino, migra e, se ele estiver vazio, copia tudo (preservando ids).
     * Se o destino já tiver usuários, apenas passa a usá-lo. Só grava a configuração após o sucesso.
     * Os dados antigos permanecem intactos na origem.
     */
    async aplicar(ator: Usuario, entrada: EntradaConfiguracao): Promise<ResultadoAplicacao> {
      exigirAdmin(ator);
      const nova = resolverEntrada(entrada);
      const mudouDados = identidadeDados(nova) !== identidadeDados(atual.config);
      const mudouConteudos = localConteudos(nova) !== localConteudos(atual.config);
      if (!mudouDados && !mudouConteudos) throw new ErroValidacao("Nenhuma alteração na configuração.");

      const destino = await abrir(nova);
      try {
        let copiouDados = false;
        if (mudouDados && (await contarUsuarios(destino.db)) === 0) {
          await copiarRegistros(atual.db, destino.db);
          copiouDados = true;
        }
        // Conteúdos só são copiados quando os registros vieram da origem (cópia) ou quando só o armazenamento mudou.
        const deveCopiarConteudos = mudouConteudos && (copiouDados || !mudouDados);
        const { copiados, ausentes } = deveCopiarConteudos ? await copiarConteudos(atual.armazenamento, destino) : { copiados: 0, ausentes: 0 };

        const atorNoDestino = await destino.db.selectFrom("usuarios").select("id").where("id", "=", ator.id).executeTakeFirst();
        await criarAuditoriaRepository(destino.db).registrar({
          usuarioId: atorNoDestino ? ator.id : null,
          acao: "configuracao.aplicar",
          detalhes: { dados: nova.dados.provedor, arquivos: nova.arquivos.provedor, copiouDados, conteudosCopiados: copiados },
        });

        salvarConfig(nova, caminhoConfig);
        return { conexao: destino, copiouDados, conteudosCopiados: copiados, conteudosAusentes: ausentes };
      } catch (erro) {
        await destino.fechar().catch(() => {});
        throw erro;
      }
    },
  };
}

export type ConfiguracaoService = ReturnType<typeof criarConfiguracaoService>;
