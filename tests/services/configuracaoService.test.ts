import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { lerConfig, type ConfigApp } from "@/lib/config";
import { abrirConexao, type Conexao } from "@/lib/conexao";
import { ErroProibido, ErroValidacao } from "@/lib/erros";
import { criarArquivoService } from "@/services/arquivoService";
import { criarConfiguracaoService, type ConfiguracaoService } from "@/services/configuracaoService";
import { criarUsuarioService } from "@/services/usuarioService";
import type { Usuario } from "@/types/usuario";

const html = (corpo: string) => ({ nome: "p.html", tipo: "text/html", conteudo: Buffer.from(corpo) });

describe("configuracaoService", () => {
  let dir: string;
  let caminhoConfig: string;
  let origem: Conexao;
  let servico: ConfiguracaoService;
  let admin: Usuario;
  let ana: Usuario;
  let arquivoId: string;
  const abertas: Conexao[] = [];

  const sqlite = (nome: string): ConfigApp => ({ dados: { provedor: "sqlite", caminho: path.join(dir, nome) }, arquivos: { provedor: "banco" } });

  beforeEach(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "showroom-cfg-"));
    caminhoConfig = path.join(dir, "config.json");
    origem = await abrirConexao(sqlite("origem.sqlite"));
    abertas.push(origem);

    const usuarios = criarUsuarioService(origem.db);
    admin = await usuarios.instalar({ nome: "Admin", email: "admin@x.com", senha: "senhaAdmin1" });
    ana = await usuarios.criarUsuario(admin, { nome: "Ana", email: "ana@x.com", senha: "senhaForte1", papel: "usuario" });
    const arquivos = criarArquivoService(origem.db, origem.armazenamento);
    const a = await arquivos.enviar(ana, { titulo: "Painel", tag: "Dados", visibilidade: "privado", compartilhadoCom: [admin.id], arquivo: html("<h1>v1</h1>") });
    await arquivos.enviarNovaVersao(ana, a.id, html("<h1>v2</h1>"));
    arquivoId = a.id;

    servico = criarConfiguracaoService({ atual: origem, caminhoConfig });
  });

  afterEach(async () => {
    for (const c of abertas.splice(0)) await c.fechar();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  describe("resolverEntrada", () => {
    it("monta a configuração a partir do formulário", () => {
      expect(
        servico.resolverEntrada({ dadosProvedor: "postgres", postgresUrl: " postgres://u:p@h/db ", arquivosProvedor: "mongodb", mongoUrl: "mongodb://m", mongoBanco: "arq" }),
      ).toEqual({ dados: { provedor: "postgres", url: "postgres://u:p@h/db" }, arquivos: { provedor: "mongodb", url: "mongodb://m", banco: "arq" } });
    });

    it("URL em branco no mesmo provedor mantém a URL atual (a senha não é reenviada pelo formulário)", () => {
      const s = criarConfiguracaoService({
        atual: { ...origem, config: { dados: { provedor: "postgres", url: "postgres://u:segredo@h/db" }, arquivos: { provedor: "mongodb", url: "mongodb://u:s@m", banco: "arq" } } },
        caminhoConfig,
      });
      expect(s.resolverEntrada({ dadosProvedor: "postgres", postgresUrl: "", arquivosProvedor: "mongodb", mongoUrl: "", mongoBanco: "" })).toEqual({
        dados: { provedor: "postgres", url: "postgres://u:segredo@h/db" },
        arquivos: { provedor: "mongodb", url: "mongodb://u:s@m", banco: "arq" },
      });
    });

    it("exige URL ao trocar para PostgreSQL ou MongoDB", () => {
      expect(() => servico.resolverEntrada({ dadosProvedor: "postgres", arquivosProvedor: "banco" })).toThrow("Informe a URL de conexão do PostgreSQL.");
      expect(() => servico.resolverEntrada({ dadosProvedor: "sqlite", sqliteCaminho: "x.sqlite", arquivosProvedor: "mongodb", mongoBanco: "b" })).toThrow(
        "Informe a URL de conexão do MongoDB.",
      );
    });

    it("recusa provedor desconhecido", () => {
      expect(() => servico.resolverEntrada({ dadosProvedor: "oracle", arquivosProvedor: "banco" })).toThrow(ErroValidacao);
    });
  });

  describe("obterResumo", () => {
    it("mostra a configuração atual com senhas mascaradas, só para admin", () => {
      const s = criarConfiguracaoService({
        atual: { ...origem, config: { dados: { provedor: "postgres", url: "postgres://u:segredo@h/db" }, arquivos: { provedor: "banco" } } },
        caminhoConfig,
      });
      const r = s.obterResumo(admin);
      expect(r.dados).toEqual({ provedor: "postgres", descricao: "postgres://u:****@h/db" });
      expect(r.arquivos).toEqual({ provedor: "banco", descricao: "Mesmo banco de dados" });
      expect(JSON.stringify(r)).not.toContain("segredo");
      expect(() => s.obterResumo(ana)).toThrow(ErroProibido);
    });
  });

  describe("testar", () => {
    it("confirma conexão SQLite válida sem criar tabelas", async () => {
      const destino = path.join(dir, "teste.sqlite");
      await expect(servico.testar(admin, { dadosProvedor: "sqlite", sqliteCaminho: destino, arquivosProvedor: "banco" })).resolves.toBe("Conexão bem-sucedida.");
    });

    it("relata falha do PostgreSQL sem expor a senha", async () => {
      const erro = await servico
        .testar(admin, { dadosProvedor: "postgres", postgresUrl: "postgres://u:senhaSecreta@127.0.0.1:1/db", arquivosProvedor: "banco" })
        .catch((e: unknown) => e);
      expect(erro).toBeInstanceOf(ErroValidacao);
      expect((erro as Error).message).toMatch(/^Não foi possível conectar ao PostgreSQL/);
      expect((erro as Error).message).not.toContain("senhaSecreta");
    });

    it("somente admin", async () => {
      await expect(servico.testar(ana, { dadosProvedor: "sqlite", sqliteCaminho: "x", arquivosProvedor: "banco" })).rejects.toThrow(ErroProibido);
    });
  });

  describe("aplicar", () => {
    const entradaSqlite = (nome: string) => ({ dadosProvedor: "sqlite", sqliteCaminho: path.join(dir, nome), arquivosProvedor: "banco" });

    it("somente admin", async () => {
      await expect(servico.aplicar(ana, entradaSqlite("novo.sqlite"))).rejects.toThrow(ErroProibido);
    });

    it("recusa configuração idêntica à atual", async () => {
      await expect(servico.aplicar(admin, entradaSqlite("origem.sqlite"))).rejects.toThrow("Nenhuma alteração na configuração.");
    });

    it("destino vazio: copia usuários, arquivos, versões, permissões, auditoria e conteúdos — preservando ids", async () => {
      const r = await servico.aplicar(admin, entradaSqlite("novo.sqlite"));
      abertas.push(r.conexao);
      expect(r).toMatchObject({ copiouDados: true, conteudosCopiados: 2, conteudosAusentes: 0 });

      const usuariosDestino = criarUsuarioService(r.conexao.db);
      await expect(usuariosDestino.autenticar({ email: "ana@x.com", senha: "senhaForte1" })).resolves.toMatchObject({ id: ana.id });

      const arquivosDestino = criarArquivoService(r.conexao.db, r.conexao.armazenamento);
      const d = await arquivosDestino.obterDetalhe(ana, arquivoId);
      expect(d.versoes.map((v) => v.numero)).toEqual([2, 1]);
      expect(d.compartilhadoCom.map((u) => u.id)).toEqual([admin.id]);
      expect((await arquivosDestino.obterConteudo(ana, arquivoId, 1)).toString()).toBe("<h1>v1</h1>");
      expect((await arquivosDestino.obterConteudo(ana, arquivoId)).toString()).toBe("<h1>v2</h1>");

      const auditoria = await r.conexao.db.selectFrom("auditoria").select("acao").execute();
      expect(auditoria.map((l) => l.acao)).toEqual(expect.arrayContaining(["sistema.instalar", "arquivo.enviar", "configuracao.aplicar"]));
    });

    it("salva o novo arquivo de configuração após o sucesso", async () => {
      const r = await servico.aplicar(admin, entradaSqlite("novo.sqlite"));
      abertas.push(r.conexao);
      expect(lerConfig(caminhoConfig).dados).toEqual({ provedor: "sqlite", caminho: path.join(dir, "novo.sqlite") });
    });

    it("destino com dados: apenas conecta, sem copiar nada", async () => {
      const existente = await abrirConexao(sqlite("existente.sqlite"));
      await criarUsuarioService(existente.db).instalar({ nome: "Outro", email: "outro@x.com", senha: "senhaOutro1" });
      await existente.fechar();

      const r = await servico.aplicar(admin, entradaSqlite("existente.sqlite"));
      abertas.push(r.conexao);
      expect(r).toMatchObject({ copiouDados: false, conteudosCopiados: 0 });
      const emails = (await r.conexao.db.selectFrom("usuarios").select("email").execute()).map((u) => u.email);
      expect(emails).toEqual(["outro@x.com"]);
    });

    it("se o destino falhar, a configuração não é alterada", async () => {
      await expect(servico.aplicar(admin, { dadosProvedor: "postgres", postgresUrl: "postgres://u:p@127.0.0.1:1/db", arquivosProvedor: "banco" })).rejects.toThrow(
        ErroValidacao,
      );
      expect(fs.existsSync(caminhoConfig)).toBe(false);
    });
  });
});
