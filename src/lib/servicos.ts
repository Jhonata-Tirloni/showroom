import "server-only";
import { criarArquivoService, type ArquivoService } from "@/services/arquivoService";
import { criarUsuarioService, type UsuarioService } from "@/services/usuarioService";
import { criarSqliteArmazenamento } from "@/storage/sqliteArmazenamento";
import { obterDb } from "./db";

export interface Servicos {
  usuarios: UsuarioService;
  arquivos: ArquivoService;
}

/** Ponto único de composição: liga services ao banco e ao armazenamento configurados. */
export async function obterServicos(): Promise<Servicos> {
  const db = await obterDb();
  return {
    usuarios: criarUsuarioService(db),
    arquivos: criarArquivoService(db, criarSqliteArmazenamento(db)),
  };
}
