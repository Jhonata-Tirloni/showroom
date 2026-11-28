import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db";
import { ErroConflito, ErroNaoAutorizado, ErroProibido, ErroValidacao } from "@/lib/erros";
import { criarUsuarioService, type UsuarioService } from "@/services/usuarioService";
import type { Usuario } from "@/types/usuario";
import { criarDbTeste } from "../helpers/db";

const ADMIN = { nome: "Admin", email: "admin@empresa.com", senha: "senhaAdmin1" };

describe("usuarioService", () => {
  let db: Db;
  let servico: UsuarioService;

  beforeEach(async () => {
    db = await criarDbTeste();
    servico = criarUsuarioService(db);
  });

  async function instalarAdmin(): Promise<Usuario> {
    return servico.instalar(ADMIN);
  }

  async function criarComum(admin: Usuario, email = "joao@empresa.com"): Promise<Usuario> {
    return servico.criarUsuario(admin, { nome: "João", email, senha: "senhaJoao1", papel: "usuario" });
  }

  describe("instalação", () => {
    it("precisa de instalação quando não há usuários", async () => {
      expect(await servico.precisaInstalar()).toBe(true);
    });

    it("cria o primeiro usuário como administrador ativo", async () => {
      const admin = await instalarAdmin();
      expect(admin).toMatchObject({ nome: "Admin", email: "admin@empresa.com", papel: "admin", ativo: true });
      expect(admin).not.toHaveProperty("senhaHash");
      expect(await servico.precisaInstalar()).toBe(false);
    });

    it("não permite instalar duas vezes", async () => {
      await instalarAdmin();
      await expect(servico.instalar({ ...ADMIN, email: "outro@empresa.com" })).rejects.toThrow(ErroProibido);
    });

    it("valida os dados da instalação", async () => {
      await expect(servico.instalar({ nome: "", email: "x", senha: "1" })).rejects.toThrow(ErroValidacao);
    });
  });

  describe("autenticação", () => {
    it("autentica com e-mail (sem diferenciar maiúsculas) e senha corretos", async () => {
      await instalarAdmin();
      const usuario = await servico.autenticar({ email: "ADMIN@empresa.com", senha: ADMIN.senha });
      expect(usuario.email).toBe("admin@empresa.com");
    });

    it("usa a mesma mensagem para senha errada e e-mail inexistente", async () => {
      await instalarAdmin();
      const msg = "E-mail ou senha inválidos.";
      await expect(servico.autenticar({ email: ADMIN.email, senha: "errada123" })).rejects.toThrow(msg);
      await expect(servico.autenticar({ email: "ninguem@empresa.com", senha: "qualquer1" })).rejects.toThrow(msg);
      await expect(servico.autenticar({ email: "ninguem@empresa.com", senha: "qualquer1" })).rejects.toThrow(ErroNaoAutorizado);
    });

    it("recusa usuário desativado", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      await servico.definirAtivo(admin, joao.id, false);
      await expect(servico.autenticar({ email: joao.email, senha: "senhaJoao1" })).rejects.toThrow(ErroNaoAutorizado);
    });
  });

  describe("gestão de usuários (admin)", () => {
    it("admin cria usuário e registra auditoria", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      expect(joao).toMatchObject({ papel: "usuario", ativo: true });
      const log = await db.selectFrom("auditoria").selectAll().where("acao", "=", "usuario.criar").execute();
      expect(log).toHaveLength(1);
      expect(log[0]).toMatchObject({ usuario_id: admin.id, alvo: joao.id });
    });

    it("usuário comum não pode criar usuários", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      await expect(criarComum(joao, "maria@empresa.com")).rejects.toThrow(ErroProibido);
    });

    it("recusa e-mail duplicado", async () => {
      const admin = await instalarAdmin();
      await criarComum(admin);
      await expect(criarComum(admin, "JOAO@empresa.com")).rejects.toThrow(ErroConflito);
    });

    it("lista usuários apenas para admin e sem hash de senha", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      const lista = await servico.listarUsuarios(admin);
      expect(lista.map((u) => u.email)).toEqual(["admin@empresa.com", "joao@empresa.com"]);
      expect(JSON.stringify(lista)).not.toMatch(/senha/i);
      await expect(servico.listarUsuarios(joao)).rejects.toThrow(ErroProibido);
    });

    it("promove um usuário a admin", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      expect((await servico.alterarPapel(admin, joao.id, "admin")).papel).toBe("admin");
    });

    it("não permite rebaixar o último administrador ativo", async () => {
      const admin = await instalarAdmin();
      await expect(servico.alterarPapel(admin, admin.id, "usuario")).rejects.toThrow("Deve existir ao menos um administrador ativo.");
    });

    it("não permite desativar a própria conta", async () => {
      const admin = await instalarAdmin();
      await expect(servico.definirAtivo(admin, admin.id, false)).rejects.toThrow("Você não pode desativar a sua própria conta.");
    });

    it("reativa um usuário desativado", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      await servico.definirAtivo(admin, joao.id, false);
      expect((await servico.definirAtivo(admin, joao.id, true)).ativo).toBe(true);
    });

    it("redefine a senha: a nova funciona e a antiga não", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      await servico.redefinirSenha(admin, joao.id, "novaSenha99");
      await expect(servico.autenticar({ email: joao.email, senha: "novaSenha99" })).resolves.toMatchObject({ id: joao.id });
      await expect(servico.autenticar({ email: joao.email, senha: "senhaJoao1" })).rejects.toThrow(ErroNaoAutorizado);
    });

    it("recusa senha nova curta", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      await expect(servico.redefinirSenha(admin, joao.id, "curta")).rejects.toThrow(ErroValidacao);
    });

    it("operações sobre usuário inexistente lançam erro de não encontrado", async () => {
      const admin = await instalarAdmin();
      await expect(servico.alterarPapel(admin, "nao-existe", "admin")).rejects.toThrow("Usuário não encontrado.");
    });
  });

  describe("compartilhamento", () => {
    it("lista usuários ativos (exceto o próprio) com dados mínimos para qualquer usuário", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      const maria = await criarComum(admin, "maria@empresa.com");
      await servico.definirAtivo(admin, maria.id, false);
      expect(await servico.listarParaCompartilhar(joao)).toEqual([{ id: admin.id, nome: "Admin", email: "admin@empresa.com" }]);
    });
  });

  describe("sessão", () => {
    it("obterUsuarioAtivo retorna o usuário ativo e null para inativo ou inexistente", async () => {
      const admin = await instalarAdmin();
      const joao = await criarComum(admin);
      expect((await servico.obterUsuarioAtivo(joao.id))?.id).toBe(joao.id);
      await servico.definirAtivo(admin, joao.id, false);
      expect(await servico.obterUsuarioAtivo(joao.id)).toBeNull();
      expect(await servico.obterUsuarioAtivo("nao-existe")).toBeNull();
    });
  });
});
