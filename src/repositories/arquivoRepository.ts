import { sql, type Insertable, type Kysely, type Updateable } from "kysely";
import type { BancoDados, TabelaArquivos, TabelaVersoesArquivo } from "@/types/banco";
import { TAGS, type ResumoArquivo, type Tag, type UsuarioResumo, type VersaoArquivo } from "@/types/arquivo";

/** Aceita a conexão ou uma transação. */
type Conexao = Kysely<BancoDados>;

/** Quem está consultando. Admin vê tudo; demais veem públicos, próprios e compartilhados. */
export interface Observador {
  id: string;
  admin: boolean;
}

export interface FiltrosListagem {
  observador?: Observador;
  situacao?: "ativos" | "excluidos" | "todos";
  tag?: Tag;
  busca?: string;
  donoId?: string;
}

export interface VersaoComRef extends VersaoArquivo {
  id: string;
  conteudoRef: string;
}

const escaparLike = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export function criarArquivoRepository(db: Conexao) {
  function consultaBase() {
    return db
      .selectFrom("arquivos as a")
      .innerJoin("usuarios as d", "d.id", "a.dono_id")
      .select([
        "a.id",
        "a.titulo",
        "a.descricao",
        "a.tag",
        "a.visibilidade",
        "a.versao_atual",
        "a.criado_em",
        "a.atualizado_em",
        "a.excluido_em",
        "a.dono_id",
        "d.nome as dono_nome",
      ]);
  }

  type Linha = Awaited<ReturnType<ReturnType<typeof consultaBase>["executeTakeFirstOrThrow"]>>;

  const paraResumo = (l: Linha): ResumoArquivo => ({
    id: l.id,
    titulo: l.titulo,
    descricao: l.descricao,
    tag: l.tag,
    visibilidade: l.visibilidade,
    versaoAtual: l.versao_atual,
    dono: { id: l.dono_id, nome: l.dono_nome },
    criadoEm: l.criado_em,
    atualizadoEm: l.atualizado_em,
    excluidoEm: l.excluido_em,
  });

  function aplicarFiltros<Q extends ReturnType<typeof consultaBase>>(q: Q, f: FiltrosListagem): Q {
    let c = q;
    const situacao = f.situacao ?? "ativos";
    if (situacao === "ativos") c = c.where("a.excluido_em", "is", null) as Q;
    if (situacao === "excluidos") c = c.where("a.excluido_em", "is not", null) as Q;
    if (f.tag) c = c.where("a.tag", "=", f.tag) as Q;
    if (f.donoId) c = c.where("a.dono_id", "=", f.donoId) as Q;
    const busca = f.busca?.trim().toLowerCase();
    if (busca) {
      const termo = `%${escaparLike(busca)}%`;
      c = c.where((eb) =>
        eb.or([
          sql<boolean>`lower(a.titulo) like ${termo} escape '\\'`,
          sql<boolean>`lower(coalesce(a.descricao, '')) like ${termo} escape '\\'`,
        ]),
      ) as Q;
    }
    const obs = f.observador;
    if (obs && !obs.admin) {
      c = c.where((eb) =>
        eb.or([
          eb("a.visibilidade", "=", "publico"),
          eb("a.dono_id", "=", obs.id),
          eb.exists(
            eb
              .selectFrom("permissoes_arquivo as p")
              .select("p.arquivo_id")
              .whereRef("p.arquivo_id", "=", "a.id")
              .where("p.usuario_id", "=", obs.id),
          ),
        ]),
      ) as Q;
    }
    return c;
  }

  return {
    async listar(f: FiltrosListagem): Promise<ResumoArquivo[]> {
      const linhas = await aplicarFiltros(consultaBase(), f).orderBy("a.atualizado_em", "desc").execute();
      return linhas.map(paraResumo);
    },

    async contarPorTag(f: FiltrosListagem): Promise<Record<Tag, number>> {
      const linhas = await aplicarFiltros(consultaBase(), f).execute();
      const contagem = Object.fromEntries(TAGS.map((t) => [t, 0])) as Record<Tag, number>;
      for (const l of linhas) contagem[l.tag] += 1;
      return contagem;
    },

    async buscarPorId(id: string): Promise<ResumoArquivo | null> {
      const l = await consultaBase().where("a.id", "=", id).executeTakeFirst();
      return l ? paraResumo(l) : null;
    },

    async temPermissao(arquivoId: string, usuarioId: string): Promise<boolean> {
      const l = await db
        .selectFrom("permissoes_arquivo")
        .select("arquivo_id")
        .where("arquivo_id", "=", arquivoId)
        .where("usuario_id", "=", usuarioId)
        .executeTakeFirst();
      return Boolean(l);
    },

    async inserir(linha: Insertable<TabelaArquivos>): Promise<void> {
      await db.insertInto("arquivos").values(linha).execute();
    },

    async atualizar(id: string, alteracoes: Updateable<TabelaArquivos>): Promise<void> {
      await db.updateTable("arquivos").set(alteracoes).where("id", "=", id).execute();
    },

    async excluirDefinitivo(id: string): Promise<void> {
      await db.deleteFrom("arquivos").where("id", "=", id).execute();
    },

    async listarVersoes(arquivoId: string): Promise<VersaoComRef[]> {
      const linhas = await db
        .selectFrom("versoes_arquivo as v")
        .leftJoin("usuarios as u", "u.id", "v.enviado_por")
        .select([
          "v.id",
          "v.numero",
          "v.conteudo_ref",
          "v.nome_original",
          "v.tamanho",
          "v.hash_sha256",
          "v.criado_em",
          "u.nome as autor",
        ])
        .where("v.arquivo_id", "=", arquivoId)
        .orderBy("v.numero", "desc")
        .execute();
      return linhas.map((l) => ({
        id: l.id,
        numero: l.numero,
        conteudoRef: l.conteudo_ref,
        nomeOriginal: l.nome_original,
        tamanho: l.tamanho,
        hashSha256: l.hash_sha256,
        enviadoPor: l.autor ?? "Usuário removido",
        criadoEm: l.criado_em,
      }));
    },

    async inserirVersao(linha: Insertable<TabelaVersoesArquivo>): Promise<void> {
      await db.insertInto("versoes_arquivo").values(linha).execute();
    },

    async removerVersoes(ids: readonly string[]): Promise<void> {
      if (ids.length === 0) return;
      await db.deleteFrom("versoes_arquivo").where("id", "in", [...ids]).execute();
    },

    async listarCompartilhados(arquivoId: string): Promise<UsuarioResumo[]> {
      return db
        .selectFrom("permissoes_arquivo as p")
        .innerJoin("usuarios as u", "u.id", "p.usuario_id")
        .select(["u.id", "u.nome", "u.email"])
        .where("p.arquivo_id", "=", arquivoId)
        .orderBy("u.nome")
        .execute();
    },

    async definirCompartilhados(arquivoId: string, usuarioIds: readonly string[]): Promise<void> {
      await db.deleteFrom("permissoes_arquivo").where("arquivo_id", "=", arquivoId).execute();
      if (usuarioIds.length === 0) return;
      await db
        .insertInto("permissoes_arquivo")
        .values(usuarioIds.map((usuario_id) => ({ arquivo_id: arquivoId, usuario_id })))
        .execute();
    },
  };
}

export type ArquivoRepository = ReturnType<typeof criarArquivoRepository>;
