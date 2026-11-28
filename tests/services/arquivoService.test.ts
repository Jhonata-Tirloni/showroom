import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db";
import { ErroNaoEncontrado, ErroProibido, ErroValidacao } from "@/lib/erros";
import { criarArquivoService, MAX_VERSOES, type ArquivoService } from "@/services/arquivoService";
import { criarUsuarioService } from "@/services/usuarioService";
import { criarSqliteArmazenamento } from "@/storage/sqliteArmazenamento";
import type { DadosEnvio } from "@/types/arquivo";
import type { Usuario } from "@/types/usuario";
import { criarDbTeste } from "../helpers/db";

const arquivoHtml = (corpo = "<h1>v1</h1>", nome = "painel.html") => ({ nome, tipo: "text/html", conteudo: Buffer.from(corpo) });

describe("arquivoService", () => {
  let db: Db;
  let servico: ArquivoService;
  let admin: Usuario;
  let ana: Usuario;
  let bruno: Usuario;
  let carla: Usuario;

  beforeEach(async () => {
    db = await criarDbTeste();
    servico = criarArquivoService(db, criarSqliteArmazenamento(db));
    const usuarios = criarUsuarioService(db);
    admin = await usuarios.instalar({ nome: "Admin", email: "admin@x.com", senha: "senhaAdmin1" });
    const novo = (nome: string) => usuarios.criarUsuario(admin, { nome, email: `${nome.toLowerCase()}@x.com`, senha: "senhaForte1", papel: "usuario" });
    ana = await novo("Ana");
    bruno = await novo("Bruno");
    carla = await novo("Carla");
  });

  function enviar(ator: Usuario, extra: Partial<DadosEnvio> = {}) {
    return servico.enviar(ator, {
      titulo: "Painel de vendas",
      descricao: "Indicadores mensais",
      tag: "Dados",
      visibilidade: "publico",
      compartilhadoCom: [],
      arquivo: arquivoHtml(),
      ...extra,
    });
  }

  const conteudo = async (ator: Usuario, id: string, versao?: number) => (await servico.obterConteudo(ator, id, versao)).toString("utf8");

  describe("envio", () => {
    it("cria o arquivo na versão 1 com o usuário como dono", async () => {
      const a = await enviar(ana);
      expect(a).toMatchObject({ titulo: "Painel de vendas", tag: "Dados", visibilidade: "publico", versaoAtual: 1, dono: { id: ana.id, nome: "Ana" } });
      expect(await conteudo(ana, a.id)).toBe("<h1>v1</h1>");
    });

    it("exige uma tag válida", async () => {
      await expect(enviar(ana, { tag: "Financeiro" as never })).rejects.toThrow("Selecione uma tag: Dados, Simuladores, Descritivos ou Outros.");
    });

    it("exige título", async () => {
      await expect(enviar(ana, { titulo: "  " })).rejects.toThrow(ErroValidacao);
    });

    it("recusa arquivo que não é HTML", async () => {
      await expect(enviar(ana, { arquivo: arquivoHtml("x", "planilha.xlsx") })).rejects.toThrow("Envie um arquivo .html ou .htm.");
    });

    it("privado: salva os usuários com acesso, ignorando o próprio dono e duplicados", async () => {
      const a = await enviar(ana, { visibilidade: "privado", compartilhadoCom: [bruno.id, bruno.id, ana.id] });
      const d = await servico.obterDetalhe(ana, a.id);
      expect(d.compartilhadoCom.map((u) => u.id)).toEqual([bruno.id]);
    });

    it("privado: recusa compartilhar com usuário inexistente", async () => {
      await expect(enviar(ana, { visibilidade: "privado", compartilhadoCom: ["fantasma"] })).rejects.toThrow("Usuário selecionado para compartilhamento não encontrado.");
    });

    it("público: descarta a lista de compartilhamento", async () => {
      const a = await enviar(ana, { visibilidade: "publico", compartilhadoCom: [bruno.id] });
      expect((await servico.obterDetalhe(ana, a.id)).compartilhadoCom).toEqual([]);
    });

    it("registra auditoria do envio", async () => {
      const a = await enviar(ana);
      const log = await db.selectFrom("auditoria").selectAll().where("acao", "=", "arquivo.enviar").execute();
      expect(log).toMatchObject([{ usuario_id: ana.id, alvo: a.id }]);
    });
  });

  describe("acesso", () => {
    it("arquivo público é visível para qualquer usuário logado", async () => {
      const a = await enviar(ana);
      expect((await servico.obterDetalhe(carla, a.id)).id).toBe(a.id);
      expect(await conteudo(carla, a.id)).toBe("<h1>v1</h1>");
    });

    it("arquivo privado é visível para dono, compartilhados e admin — e oculto para os demais", async () => {
      const a = await enviar(ana, { visibilidade: "privado", compartilhadoCom: [bruno.id] });
      for (const u of [ana, bruno, admin]) await expect(servico.obterDetalhe(u, a.id)).resolves.toBeTruthy();
      await expect(servico.obterDetalhe(carla, a.id)).rejects.toThrow(ErroNaoEncontrado);
      await expect(servico.obterConteudo(carla, a.id)).rejects.toThrow(ErroNaoEncontrado);
    });

    it("podeEditar é verdadeiro só para dono e admin", async () => {
      const a = await enviar(ana, { visibilidade: "privado", compartilhadoCom: [bruno.id] });
      expect((await servico.obterDetalhe(ana, a.id)).podeEditar).toBe(true);
      expect((await servico.obterDetalhe(admin, a.id)).podeEditar).toBe(true);
      expect((await servico.obterDetalhe(bruno, a.id)).podeEditar).toBe(false);
    });

    it("usuário desativado perde acesso mesmo se compartilhado", async () => {
      const a = await enviar(ana, { visibilidade: "privado", compartilhadoCom: [bruno.id] });
      await expect(servico.obterDetalhe({ ...bruno, ativo: false }, a.id)).rejects.toThrow(ErroNaoEncontrado);
    });

    it("id inexistente lança não encontrado", async () => {
      await expect(servico.obterDetalhe(ana, "nao-existe")).rejects.toThrow("Arquivo não encontrado.");
    });
  });

  describe("listagem", () => {
    it("lista apenas o que o usuário pode ver, mais recentes primeiro", async () => {
      const pub = await enviar(ana, { titulo: "Público" });
      const privAna = await enviar(ana, { titulo: "Privado Ana", visibilidade: "privado" });
      const privComCarla = await enviar(bruno, { titulo: "Privado com Carla", visibilidade: "privado", compartilhadoCom: [carla.id] });

      const titulos = async (u: Usuario) => (await servico.listarVisiveis(u, {})).map((a) => a.titulo);
      expect(await titulos(carla)).toEqual([privComCarla.titulo, pub.titulo]);
      expect(await titulos(ana)).toEqual([privAna.titulo, pub.titulo]);
      expect(await titulos(admin)).toEqual([privComCarla.titulo, privAna.titulo, pub.titulo]);
    });

    it("filtra por tag, por busca no título/descrição e por 'meus'", async () => {
      await enviar(ana, { titulo: "Simulador de crédito", tag: "Simuladores" });
      await enviar(bruno, { titulo: "Relatório", descricao: "Crédito rural", tag: "Descritivos" });
      await enviar(bruno, { titulo: "Outro", tag: "Outros" });

      const titulos = async (f: Parameters<ArquivoService["listarVisiveis"]>[1]) => (await servico.listarVisiveis(ana, f)).map((a) => a.titulo);
      expect(await titulos({ tag: "Simuladores" })).toEqual(["Simulador de crédito"]);
      expect(await titulos({ busca: "crédito" })).toEqual(["Relatório", "Simulador de crédito"]);
      expect(await titulos({ escopo: "meus" })).toEqual(["Simulador de crédito"]);
    });

    it("não lista arquivos excluídos", async () => {
      const a = await enviar(ana);
      await servico.excluir(ana, a.id);
      expect(await servico.listarVisiveis(ana, {})).toEqual([]);
    });

    it("conta arquivos visíveis por tag", async () => {
      await enviar(ana, { tag: "Dados" });
      await enviar(ana, { tag: "Dados" });
      await enviar(ana, { tag: "Outros" });
      await enviar(bruno, { tag: "Simuladores", visibilidade: "privado" });
      expect(await servico.contarPorTag(ana)).toEqual({ Dados: 2, Simuladores: 0, Descritivos: 0, Outros: 1 });
    });
  });

  describe("versionamento", () => {
    it("nova versão incrementa o número e passa a ser a atual", async () => {
      const a = await enviar(ana);
      const v2 = await servico.enviarNovaVersao(ana, a.id, arquivoHtml("<h1>v2</h1>"));
      expect(v2.versaoAtual).toBe(2);
      expect(await conteudo(carla, a.id)).toBe("<h1>v2</h1>");
      expect(await conteudo(carla, a.id, 1)).toBe("<h1>v1</h1>");
    });

    it(`mantém apenas as últimas ${4} versões e apaga o conteúdo das antigas`, async () => {
      expect(MAX_VERSOES).toBe(4);
      const a = await enviar(ana);
      for (let v = 2; v <= 6; v++) await servico.enviarNovaVersao(ana, a.id, arquivoHtml(`<h1>v${v}</h1>`));
      const d = await servico.obterDetalhe(ana, a.id);
      expect(d.versoes.map((v) => v.numero)).toEqual([6, 5, 4, 3]);
      await expect(servico.obterConteudo(ana, a.id, 2)).rejects.toThrow("Versão não encontrada.");
      const blobs = await db.selectFrom("conteudos").select("chave").execute();
      expect(blobs).toHaveLength(4);
    });

    it("recusa versão idêntica à atual", async () => {
      const a = await enviar(ana);
      await expect(servico.enviarNovaVersao(ana, a.id, arquivoHtml("<h1>v1</h1>"))).rejects.toThrow("O arquivo enviado é idêntico à versão atual.");
    });

    it("usuário compartilhado não pode enviar versão; admin pode", async () => {
      const a = await enviar(ana, { visibilidade: "privado", compartilhadoCom: [bruno.id] });
      await expect(servico.enviarNovaVersao(bruno, a.id, arquivoHtml("<h1>x</h1>"))).rejects.toThrow(ErroProibido);
      await expect(servico.enviarNovaVersao(admin, a.id, arquivoHtml("<h1>admin</h1>"))).resolves.toMatchObject({ versaoAtual: 2 });
    });

    it("restaurar uma versão antiga cria uma nova versão com aquele conteúdo", async () => {
      const a = await enviar(ana);
      await servico.enviarNovaVersao(ana, a.id, arquivoHtml("<h1>v2</h1>"));
      const r = await servico.restaurarVersao(ana, a.id, 1);
      expect(r.versaoAtual).toBe(3);
      expect(await conteudo(ana, a.id)).toBe("<h1>v1</h1>");
    });

    it("restaurar a versão atual é recusado", async () => {
      const a = await enviar(ana);
      await expect(servico.restaurarVersao(ana, a.id, 1)).rejects.toThrow("Esta já é a versão atual.");
    });

    it("guarda metadados da versão (tamanho, hash e autor)", async () => {
      const a = await enviar(ana);
      const [v1] = (await servico.obterDetalhe(ana, a.id)).versoes;
      expect(v1).toMatchObject({ numero: 1, tamanho: 11, nomeOriginal: "painel.html", enviadoPor: "Ana" });
      expect(v1?.hashSha256).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe("edição de dados", () => {
    it("dono altera título, tag e torna privado compartilhando com alguém", async () => {
      const a = await enviar(ana);
      const d = await servico.atualizarDados(ana, a.id, { titulo: "Novo", descricao: "", tag: "Outros", visibilidade: "privado", compartilhadoCom: [carla.id] });
      expect(d).toMatchObject({ titulo: "Novo", descricao: null, tag: "Outros", visibilidade: "privado", versaoAtual: 1 });
      expect(d.compartilhadoCom.map((u) => u.nome)).toEqual(["Carla"]);
      await expect(servico.obterDetalhe(bruno, a.id)).rejects.toThrow(ErroNaoEncontrado);
    });

    it("não-dono não pode editar", async () => {
      const a = await enviar(ana);
      await expect(servico.atualizarDados(bruno, a.id, { titulo: "x", tag: "Dados", visibilidade: "publico", compartilhadoCom: [] })).rejects.toThrow(ErroProibido);
    });

    it("admin transfere o dono", async () => {
      const a = await enviar(ana);
      const d = await servico.alterarDono(admin, a.id, bruno.id);
      expect(d.dono.id).toBe(bruno.id);
      await expect(servico.alterarDono(ana, a.id, ana.id)).rejects.toThrow(ErroProibido);
    });
  });

  describe("exclusão", () => {
    it("dono exclui (soft delete): some para todos, inclusive o dono", async () => {
      const a = await enviar(ana);
      await servico.excluir(ana, a.id);
      await expect(servico.obterDetalhe(ana, a.id)).rejects.toThrow(ErroNaoEncontrado);
      await expect(servico.obterConteudo(carla, a.id)).rejects.toThrow(ErroNaoEncontrado);
    });

    it("não-dono não pode excluir", async () => {
      const a = await enviar(ana);
      await expect(servico.excluir(bruno, a.id)).rejects.toThrow(ErroProibido);
    });

    it("admin lista excluídos, restaura e expurga", async () => {
      const a = await enviar(ana);
      const b = await enviar(bruno, { titulo: "B" });
      await servico.excluir(ana, a.id);
      await servico.excluir(bruno, b.id);

      const lista = await servico.listarParaAdmin(admin, { situacao: "excluidos" });
      expect(lista.map((x) => x.id).sort()).toEqual([a.id, b.id].sort());
      expect(lista[0]?.excluidoEm).toBeTruthy();

      await servico.restaurarExcluido(admin, a.id);
      expect((await servico.obterDetalhe(ana, a.id)).id).toBe(a.id);

      await servico.expurgar(admin, b.id);
      expect(await servico.listarParaAdmin(admin, { situacao: "excluidos" })).toEqual([]);
      const restantes = await db.selectFrom("conteudos").select("chave").execute();
      expect(restantes).toHaveLength(1);
    });

    it("somente admin restaura e expurga", async () => {
      const a = await enviar(ana);
      await servico.excluir(ana, a.id);
      await expect(servico.restaurarExcluido(ana, a.id)).rejects.toThrow(ErroProibido);
      await expect(servico.expurgar(ana, a.id)).rejects.toThrow(ErroProibido);
      await expect(servico.listarParaAdmin(ana, {})).rejects.toThrow(ErroProibido);
    });

    it("admin lista ativos por padrão", async () => {
      await enviar(ana, { visibilidade: "privado" });
      const lista = await servico.listarParaAdmin(admin, {});
      expect(lista).toHaveLength(1);
      expect(lista[0]?.excluidoEm).toBeNull();
    });
  });

  describe("consistência entre banco e armazenamento", () => {
    const blobs = async () => (await db.selectFrom("conteudos").select("chave").execute()).length;

    it("se a transação do envio falhar, o conteúdo gravado é removido", async () => {
      // Dono inexistente viola a chave estrangeira dentro da transação.
      const fantasma = { ...ana, id: "usuario-inexistente" };
      await expect(enviar(fantasma)).rejects.toThrow();
      expect(await blobs()).toBe(0);
      expect(await db.selectFrom("arquivos").select("id").execute()).toEqual([]);
    });

    it("se a transação da nova versão falhar, o conteúdo gravado é removido e a versão atual não muda", async () => {
      const a = await enviar(ana);
      const adminFantasma = { ...admin, id: "admin-inexistente" };
      await expect(servico.enviarNovaVersao(adminFantasma, a.id, arquivoHtml("<h1>v2</h1>"))).rejects.toThrow();
      expect(await blobs()).toBe(1);
      expect((await servico.obterDetalhe(ana, a.id)).versaoAtual).toBe(1);
    });
  });
});
