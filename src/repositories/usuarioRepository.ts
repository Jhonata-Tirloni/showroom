import type { Selectable } from "kysely";
import type { Db } from "@/lib/db";
import type { UsuarioResumo } from "@/types/arquivo";
import type { TabelaUsuarios } from "@/types/banco";
import type { Papel, Usuario } from "@/types/usuario";

type LinhaUsuario = Selectable<TabelaUsuarios>;

export interface UsuarioComSenha extends Usuario {
  senhaHash: string;
}

export interface NovoUsuario {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  papel: Papel;
  criadoEm: string;
}

export interface AlteracoesUsuario {
  papel?: Papel;
  ativo?: boolean;
  senhaHash?: string;
}

function paraUsuario(l: LinhaUsuario): Usuario {
  return { id: l.id, nome: l.nome, email: l.email, papel: l.papel, ativo: l.ativo === 1, criadoEm: l.criado_em };
}

export function criarUsuarioRepository(db: Db) {
  return {
    async contar(): Promise<number> {
      const r = await db.selectFrom("usuarios").select((eb) => eb.fn.countAll<number>().as("total")).executeTakeFirstOrThrow();
      return Number(r.total);
    },

    async contarAdminsAtivos(): Promise<number> {
      const r = await db
        .selectFrom("usuarios")
        .select((eb) => eb.fn.countAll<number>().as("total"))
        .where("papel", "=", "admin")
        .where("ativo", "=", 1)
        .executeTakeFirstOrThrow();
      return Number(r.total);
    },

    async buscarPorId(id: string): Promise<Usuario | null> {
      const l = await db.selectFrom("usuarios").selectAll().where("id", "=", id).executeTakeFirst();
      return l ? paraUsuario(l) : null;
    },

    async buscarPorEmailComSenha(email: string): Promise<UsuarioComSenha | null> {
      const l = await db.selectFrom("usuarios").selectAll().where("email", "=", email).executeTakeFirst();
      return l ? { ...paraUsuario(l), senhaHash: l.senha_hash } : null;
    },

    async listar(): Promise<Usuario[]> {
      const linhas = await db.selectFrom("usuarios").selectAll().orderBy("criado_em").orderBy("email").execute();
      return linhas.map(paraUsuario);
    },

    async listarAtivosExceto(id: string): Promise<UsuarioResumo[]> {
      return db.selectFrom("usuarios").select(["id", "nome", "email"]).where("ativo", "=", 1).where("id", "!=", id).orderBy("nome").execute();
    },

    async inserir(u: NovoUsuario): Promise<Usuario> {
      const l = await db
        .insertInto("usuarios")
        .values({ id: u.id, nome: u.nome, email: u.email, senha_hash: u.senhaHash, papel: u.papel, ativo: 1, criado_em: u.criadoEm })
        .returningAll()
        .executeTakeFirstOrThrow();
      return paraUsuario(l);
    },

    async atualizar(id: string, alt: AlteracoesUsuario): Promise<Usuario | null> {
      const l = await db
        .updateTable("usuarios")
        .set({
          ...(alt.papel !== undefined && { papel: alt.papel }),
          ...(alt.ativo !== undefined && { ativo: alt.ativo ? 1 : 0 }),
          ...(alt.senhaHash !== undefined && { senha_hash: alt.senhaHash }),
        })
        .where("id", "=", id)
        .returningAll()
        .executeTakeFirst();
      return l ? paraUsuario(l) : null;
    },
  };
}

export type UsuarioRepository = ReturnType<typeof criarUsuarioRepository>;
