import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { abrirConexao, type Conexao } from "@/lib/conexao";
import { criarArquivoService } from "@/services/arquivoService";
import { criarConfiguracaoService } from "@/services/configuracaoService";
import { criarUsuarioService } from "@/services/usuarioService";
import { configMongo, criarBancoPostgres } from "./helpers";

const html = (corpo: string) => ({ nome: "p.html", tipo: "text/html", conteudo: Buffer.from(corpo) });

describe("migração SQLite → PostgreSQL + MongoDB", () => {
  const abertas: Conexao[] = [];
  afterEach(async () => {
    for (const c of abertas.splice(0)) await c.fechar();
  });

  async function origemComDados() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "showroom-mig-"));
    const origem = await abrirConexao({ dados: { provedor: "sqlite", caminho: path.join(dir, "o.sqlite") }, arquivos: { provedor: "banco" } });
    abertas.push(origem);
    const usuarios = criarUsuarioService(origem.db);
    const admin = await usuarios.instalar({ nome: "Admin", email: "admin@x.com", senha: "senhaAdmin1" });
    const ana = await usuarios.criarUsuario(admin, { nome: "Ana", email: "ana@x.com", senha: "senhaForte1", papel: "usuario" });
    const arquivos = criarArquivoService(origem.db, origem.armazenamento);
    const a = await arquivos.enviar(ana, { titulo: "Painel", tag: "Dados", visibilidade: "privado", compartilhadoCom: [admin.id], arquivo: html("<h1>v1</h1>") });
    await arquivos.enviarNovaVersao(ana, a.id, html("<h1>v2</h1>"));
    return { dir, origem, admin, ana, arquivoId: a.id };
  }

  it("copia dados para o PostgreSQL e conteúdos para o MongoDB", async () => {
    const { dir, origem, admin, ana, arquivoId } = await origemComDados();
    const mongo = configMongo();
    const servico = criarConfiguracaoService({ atual: origem, caminhoConfig: path.join(dir, "config.json") });

    const r = await servico.aplicar(admin, {
      dadosProvedor: "postgres",
      postgresUrl: await criarBancoPostgres(),
      arquivosProvedor: "mongodb",
      mongoUrl: mongo.url,
      mongoBanco: mongo.banco,
    });
    abertas.push(r.conexao);
    expect(r).toMatchObject({ copiouDados: true, conteudosCopiados: 2, conteudosAusentes: 0 });

    const arquivos = criarArquivoService(r.conexao.db, r.conexao.armazenamento);
    expect((await arquivos.obterConteudo(ana, arquivoId, 1)).toString()).toBe("<h1>v1</h1>");
    expect((await arquivos.obterConteudo(admin, arquivoId)).toString()).toBe("<h1>v2</h1>");
    expect(await r.conexao.db.selectFrom("conteudos").select("chave").execute()).toEqual([]);
    await expect(criarUsuarioService(r.conexao.db).autenticar({ email: "ana@x.com", senha: "senhaForte1" })).resolves.toMatchObject({ id: ana.id });
  });

  it("trocar apenas o armazenamento (banco → MongoDB) copia só os conteúdos", async () => {
    const { dir, origem, admin, ana, arquivoId } = await origemComDados();
    const mongo = configMongo();
    const servico = criarConfiguracaoService({ atual: origem, caminhoConfig: path.join(dir, "config.json") });

    const r = await servico.aplicar(admin, {
      dadosProvedor: "sqlite",
      sqliteCaminho: (origem.config.dados as { caminho: string }).caminho,
      arquivosProvedor: "mongodb",
      mongoUrl: mongo.url,
      mongoBanco: mongo.banco,
    });
    abertas.push(r.conexao);
    expect(r).toMatchObject({ copiouDados: false, conteudosCopiados: 2 });
    const arquivos = criarArquivoService(r.conexao.db, r.conexao.armazenamento);
    expect((await arquivos.obterConteudo(ana, arquivoId)).toString()).toBe("<h1>v2</h1>");
  });
});
