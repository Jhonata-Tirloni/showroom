import { ErroNaoAutorizado } from "@/lib/erros";
import type { Limitador } from "@/lib/limitador";
import type { Usuario } from "@/types/usuario";
import type { UsuarioService } from "./usuarioService";

export interface TentativaLogin {
  email: string;
  senha: string;
  ip: string;
}

/** Autenticação com proteção contra força bruta (falhas por e-mail + IP). */
export function criarLoginService(usuarios: UsuarioService, limitador: Limitador) {
  return {
    async entrar({ email, senha, ip }: TentativaLogin): Promise<Usuario> {
      const chave = `${email.trim().toLowerCase()}|${ip}`;
      const { permitido, segundosRestantes } = limitador.verificar(chave);
      if (!permitido) {
        throw new ErroNaoAutorizado(`Muitas tentativas de entrada. Tente novamente em ${Math.ceil(segundosRestantes / 60)} minuto(s).`);
      }
      try {
        const usuario = await usuarios.autenticar({ email, senha });
        limitador.limpar(chave);
        return usuario;
      } catch (erro) {
        if (erro instanceof ErroNaoAutorizado) limitador.registrarFalha(chave);
        throw erro;
      }
    },
  };
}

export type LoginService = ReturnType<typeof criarLoginService>;
