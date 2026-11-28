import { afterEach, describe, expect, it } from "vitest";
import { abrirConexao, testarConexao, type Conexao } from "@/lib/conexao";
import { criarArquivoService } from "@/services/arquivoService";
import { criarUsuarioService } from "@/services/usuarioService";
import { testarContratoArmazenamento } from "../storage/contrato";
import { configPostgres } from "./helpers";

const html = (corpo: string) => ({ nome: "p.html", tipo: "text/html", conteudo: Buffer.from(corpo) });

describe("PostgreSQL", () => {
  const abertas: Conexao[] = [];
  const abrir = async (): Promise<Conexao> => {
    const c = await abrirConexao(await configPostgres());
    abertas.push(c);
    return c;
  };

  afterEach(async () => {
    for (const c of abertas.splice(0)) await c.fechar();
  });

  it("testarConexao aceita um PostgreSQL acessível", async () => {
    await expect(testarConexao(await configPostgres())).resolves.toBeUndefined();
  });

  it("migrações são idempotentes (reabrir o mesmo banco)", async () => {
    const config = await configPostgres();
    await (await abrirConexao(config)).fechar();
    const c = await abrirConexao(config);
    abertas.push(c);
    expect(await criarUsuarioService(c.db).precisaInstalar()).toBe(true);
  });

  describe("armazenamento no próprio PostgreSQL (bytea)", () => {
    testarContratoArmazenamento(async () => (await abrir()).armazenamento);
  });

  it("fluxo completo: instalação, usuários, envio privado, busca, versões e expurgo", async () => {
    const c = await abrir();
    const usuarios = criarUsuarioService(c.db);
    const arquivos = criarArquivoService(c.db, c.armazenamento);

    const admin = await usuarios.instalar({ nome: "Admin", email: "admin@x.com", senha: "senhaAdmin1" });
    const ana = await usuarios.criarUsuario(admin, { nome: "Ana", email: "ana@x.com", senha: "senhaForte1", papel: "usuario" });
    const bruno = await usuarios.criarUsuario(admin, { nome: "Bruno", email: "bruno@x.com", senha: "senhaForte1", papel: "usuario" });
    await expect(usuarios.criarUsuario(admin, { nome: "Dup", email: "ANA@x.com", senha: "senhaForte1", papel: "usuario" })).rejects.toThrow("Já existe");
    await expect(usuarios.alterarPapel(admin, admin.id, "usuario")).rejects.toThrow("administrador ativo");

    const privado = await arquivos.enviar(ana, { titulo: "Simulador 100%_real", descricao: "Crédito", tag: "Simuladores", visibilidade: "privado", compartilhadoCom: [], arquivo: html("<h1>v1</h1>") });
    await arquivos.enviar(bruno, { titulo: "Relatório", tag: "Dados", visibilidade: "publico", compartilhadoCom: [], arquivo: html("<p>r</p>") });

    expect((await arquivos.listarVisiveis(bruno, {})).map((a) => a.titulo)).toEqual(["Relatório"]);
    expect((await arquivos.listarVisiveis(ana, { busca: "100%_" })).map((a) => a.titulo)).toEqual(["Simulador 100%_real"]);
    expect(await arquivos.listarVisiveis(ana, { busca: "%" })).toHaveLength(1);
    expect(await arquivos.contarPorTag(admin)).toEqual({ Dados: 1, Simuladores: 1, Descritivos: 0, Outros: 0 });

    for (let v = 2; v <= 6; v++) await arquivos.enviarNovaVersao(ana, privado.id, html(`<h1>v${v}</h1>`));
    const d = await arquivos.obterDetalhe(ana, privado.id);
    expect(d.versoes.map((v) => v.numero)).toEqual([6, 5, 4, 3]);
    expect((await arquivos.obterConteudo(admin, privado.id, 3)).toString()).toBe("<h1>v3</h1>");

    await arquivos.excluir(ana, privado.id);
    await arquivos.expurgar(admin, privado.id);
    const blobs = await c.db.selectFrom("conteudos").select("chave").execute();
    expect(blobs).toHaveLength(1);
  });
});
