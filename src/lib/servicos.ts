import "server-only";
import { criarArquivoService, type ArquivoService } from "@/services/arquivoService";
import { criarConfiguracaoService, type ConfiguracaoService } from "@/services/configuracaoService";
import { criarUsuarioService, type UsuarioService } from "@/services/usuarioService";
import { CAMINHO_CONFIG_PADRAO } from "./config";
import { obterConexao } from "./conexao";

export interface Servicos {
  usuarios: UsuarioService;
  arquivos: ArquivoService;
  configuracao: ConfiguracaoService;
}

/** Ponto único de composição: liga os services ao banco e ao armazenamento configurados. */
export async function obterServicos(): Promise<Servicos> {
  const conexao = await obterConexao();
  return {
    usuarios: criarUsuarioService(conexao.db),
    arquivos: criarArquivoService(conexao.db, conexao.armazenamento),
    configuracao: criarConfiguracaoService({ atual: conexao, caminhoConfig: CAMINHO_CONFIG_PADRAO }),
  };
}
