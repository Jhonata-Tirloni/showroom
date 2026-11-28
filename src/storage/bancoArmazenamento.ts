import crypto from "node:crypto";
import type { Db } from "@/lib/db";
import type { ArmazenamentoArquivos } from "./armazenamento";

/** Conteúdo na tabela `conteudos` do próprio banco de dados (SQLite ou PostgreSQL). */
export function criarBancoArmazenamento(db: Db): ArmazenamentoArquivos {
  return {
    async salvar(conteudo) {
      const chave = crypto.randomUUID();
      await db.insertInto("conteudos").values({ chave, dados: conteudo, criado_em: new Date().toISOString() }).execute();
      return chave;
    },

    async ler(chave) {
      const linha = await db.selectFrom("conteudos").select("dados").where("chave", "=", chave).executeTakeFirst();
      return linha ? Buffer.from(linha.dados) : null;
    },

    async remover(chaves) {
      if (chaves.length === 0) return;
      await db.deleteFrom("conteudos").where("chave", "in", [...chaves]).execute();
    },
  };
}
