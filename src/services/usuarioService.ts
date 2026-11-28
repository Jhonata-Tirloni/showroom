import crypto from "node:crypto";
import type { Db } from "@/lib/db";
import { ErroConflito, ErroNaoAutorizado, ErroNaoEncontrado, ErroProibido, ErroValidacao } from "@/lib/erros";
import { compararComHashFicticio, gerarHashSenha, verificarSenha } from "@/lib/senha";
import { criarAuditoriaRepository } from "@/repositories/auditoriaRepository";
import { criarUsuarioRepository } from "@/repositories/usuarioRepository";
import type { UsuarioResumo } from "@/types/arquivo";
import type { Papel, Usuario } from "@/types/usuario";
import {
  esquemaCriarUsuario,
  esquemaInstalacao,
  esquemaLogin,
  esquemaPapel,
  esquemaSenha,
  type DadosCriarUsuario,
  type DadosInstalacao,
  type DadosLogin,
} from "@/validations/usuario";
import { validar } from "@/validations/validar";

const CREDENCIAIS_INVALIDAS = "E-mail ou senha inválidos.";

function exigirAdmin(ator: Usuario): void {
  if (ator.papel !== "admin" || !ator.ativo) throw new ErroProibido();
}

export function criarUsuarioService(db: Db) {
  const usuarios = criarUsuarioRepository(db);
  const auditoria = criarAuditoriaRepository(db);

  async function inserir(dados: { nome: string; email: string; senha: string; papel: Papel }): Promise<Usuario> {
    if (await usuarios.buscarPorEmailComSenha(dados.email)) throw new ErroConflito("Já existe um usuário com este e-mail.");
    return usuarios.inserir({
      id: crypto.randomUUID(),
      nome: dados.nome,
      email: dados.email,
      senhaHash: await gerarHashSenha(dados.senha),
      papel: dados.papel,
      criadoEm: new Date().toISOString(),
    });
  }

  async function buscarOuFalhar(id: string): Promise<Usuario> {
    const u = await usuarios.buscarPorId(id);
    if (!u) throw new ErroNaoEncontrado("Usuário não encontrado.");
    return u;
  }

  /** Garante que a alteração não deixe o sistema sem administrador ativo. */
  async function protegerUltimoAdmin(alvo: Usuario): Promise<void> {
    if (alvo.papel === "admin" && alvo.ativo && (await usuarios.contarAdminsAtivos()) <= 1) {
      throw new ErroValidacao("Deve existir ao menos um administrador ativo.");
    }
  }

  return {
    async precisaInstalar(): Promise<boolean> {
      return (await usuarios.contar()) === 0;
    },

    /** Cria o primeiro administrador. Só funciona enquanto não houver usuários. */
    async instalar(entrada: DadosInstalacao): Promise<Usuario> {
      const dados = validar(esquemaInstalacao, entrada);
      if ((await usuarios.contar()) > 0) throw new ErroProibido("A aplicação já foi instalada.");
      const admin = await inserir({ ...dados, papel: "admin" });
      await auditoria.registrar({ usuarioId: admin.id, acao: "sistema.instalar", alvo: admin.id });
      return admin;
    },

    async autenticar(entrada: DadosLogin): Promise<Usuario> {
      const dados = validar(esquemaLogin, entrada);
      const u = await usuarios.buscarPorEmailComSenha(dados.email);
      // Sempre compara uma senha, para não revelar pelo tempo de resposta se o e-mail existe.
      const senhaOk = u ? await verificarSenha(dados.senha, u.senhaHash) : await compararComHashFicticio(dados.senha);
      if (!u || !senhaOk || !u.ativo) throw new ErroNaoAutorizado(CREDENCIAIS_INVALIDAS);
      const { senhaHash: _omitido, ...usuario } = u;
      return usuario;
    },

    async obterUsuarioAtivo(id: string): Promise<Usuario | null> {
      const u = await usuarios.buscarPorId(id);
      return u?.ativo ? u : null;
    },

    async listarUsuarios(ator: Usuario): Promise<Usuario[]> {
      exigirAdmin(ator);
      return usuarios.listar();
    },

    /** Pessoas com quem o usuário pode compartilhar um arquivo privado (dados mínimos). */
    async listarParaCompartilhar(ator: Usuario): Promise<UsuarioResumo[]> {
      if (!ator.ativo) throw new ErroProibido();
      return usuarios.listarAtivosExceto(ator.id);
    },

    async criarUsuario(ator: Usuario, entrada: DadosCriarUsuario): Promise<Usuario> {
      exigirAdmin(ator);
      const dados = validar(esquemaCriarUsuario, entrada);
      const novo = await inserir(dados);
      await auditoria.registrar({ usuarioId: ator.id, acao: "usuario.criar", alvo: novo.id, detalhes: { papel: novo.papel } });
      return novo;
    },

    async alterarPapel(ator: Usuario, id: string, novoPapel: Papel): Promise<Usuario> {
      exigirAdmin(ator);
      const papel = validar(esquemaPapel, novoPapel);
      const alvo = await buscarOuFalhar(id);
      if (alvo.papel === papel) return alvo;
      if (papel !== "admin") await protegerUltimoAdmin(alvo);
      const atualizado = await usuarios.atualizar(id, { papel });
      await auditoria.registrar({ usuarioId: ator.id, acao: "usuario.alterar_papel", alvo: id, detalhes: { de: alvo.papel, para: papel } });
      return atualizado ?? alvo;
    },

    async definirAtivo(ator: Usuario, id: string, ativo: boolean): Promise<Usuario> {
      exigirAdmin(ator);
      if (!ativo && ator.id === id) throw new ErroValidacao("Você não pode desativar a sua própria conta.");
      const alvo = await buscarOuFalhar(id);
      if (alvo.ativo === ativo) return alvo;
      if (!ativo) await protegerUltimoAdmin(alvo);
      const atualizado = await usuarios.atualizar(id, { ativo });
      await auditoria.registrar({ usuarioId: ator.id, acao: ativo ? "usuario.reativar" : "usuario.desativar", alvo: id });
      return atualizado ?? alvo;
    },

    async redefinirSenha(ator: Usuario, id: string, novaSenha: string): Promise<void> {
      exigirAdmin(ator);
      const senha = validar(esquemaSenha, novaSenha);
      await buscarOuFalhar(id);
      await usuarios.atualizar(id, { senhaHash: await gerarHashSenha(senha) });
      await auditoria.registrar({ usuarioId: ator.id, acao: "usuario.redefinir_senha", alvo: id });
    },
  };
}

export type UsuarioService = ReturnType<typeof criarUsuarioService>;
