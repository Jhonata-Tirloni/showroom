import "server-only";
import { criarArquivoService, type ArquivoService } from "@/services/arquivoService";
import { criarConfiguracaoService, type ConfiguracaoService } from "@/services/configuracaoService";
import { criarLoginService, type LoginService } from "@/services/loginService";
import { criarUsuarioService, type UsuarioService } from "@/services/usuarioService";
import { CAMINHO_CONFIG_PADRAO } from "./config";
import { obterConexao } from "./conexao";
import { criarLimitador, type Limitador } from "./limitador";

export interface Servicos {
  usuarios: UsuarioService;
  arquivos: ArquivoService;
  configuracao: ConfiguracaoService;
  login: LoginService;
}

// 5 falhas por e-mail + IP a cada 15 minutos. Em memória: vale por processo (ver README).
const global = globalThis as unknown as { __showroomLimitador?: Limitador };
const limitadorLogin = (): Limitador => (global.__showroomLimitador ??= criarLimitador({ maxFalhas: 5, janelaMs: 15 * 60_000 }));

/** Ponto único de composição: liga os services ao banco e ao armazenamento configurados. */
export async function obterServicos(): Promise<Servicos> {
  const conexao = await obterConexao();
  const usuarios = criarUsuarioService(conexao.db);
  return {
    usuarios,
    login: criarLoginService(usuarios, limitadorLogin()),
    arquivos: criarArquivoService(conexao.db, conexao.armazenamento),
    configuracao: criarConfiguracaoService({ atual: conexao, caminhoConfig: CAMINHO_CONFIG_PADRAO }),
  };
}
