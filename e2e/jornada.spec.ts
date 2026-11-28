import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Jornada completa em um navegador real, contra o build de produção.
 * Os passos são sequenciais: cada um depende do estado deixado pelo anterior.
 */
test.describe.configure({ mode: "serial" });

const CAPTURAS = path.resolve(".e2e/capturas");
const SENHA = "senhaForte1";

/** HTML que tenta escapar do sandbox: ler a página pai e o cookie de sessão. */
const HTML_V1 = `<!doctype html><html><body>
<h1 id="titulo">Simulador v1</h1>
<p id="isolamento">verificando</p>
<script>
  let r = "isolado";
  try { void parent.document.title; r = "VAZOU-PARENT"; } catch (e) {}
  try { if (document.cookie) r = "VAZOU-COOKIE"; } catch (e) {}
  document.getElementById("isolamento").textContent = r;
</script></body></html>`;

const arquivo = (nome: string, corpo: string) => ({ name: nome, mimeType: "text/html", buffer: Buffer.from(corpo) });

const errosCsp: string[] = [];
let arquivoUrl = "";

async function novaPagina(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext({ locale: "pt-BR" })).newPage();
  page.on("console", (m) => {
    if (m.type() === "error" && /Content Security Policy/i.test(m.text())) errosCsp.push(m.text());
  });
  return page;
}

async function entrar(browser: Browser, email: string, senha = SENHA): Promise<Page> {
  const page = await novaPagina(browser);
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/");
  return page;
}

async function capturar(page: Page, nome: string): Promise<void> {
  for (const [largura, altura] of [
    [375, 812],
    [1440, 900],
  ] as const) {
    await page.setViewportSize({ width: largura, height: altura });
    // Nenhuma tela pode ter rolagem horizontal.
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `largura da página "${nome}" em ${largura}px`).toBeLessThanOrEqual(largura);
    await page.screenshot({ path: path.join(CAPTURAS, `${nome}-${largura}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 800 });
}

let admin: Page;

test("1. instalação cria o administrador e bloqueia a tela de instalação", async ({ browser }) => {
  admin = await novaPagina(browser);
  await admin.goto("/");
  await expect(admin).toHaveURL(/\/instalacao$/);
  await capturar(admin, "01-instalacao");

  await admin.getByLabel("Nome").fill("Admin Geral");
  await admin.getByLabel("E-mail").fill("admin@empresa.com");
  await admin.getByLabel(/Senha/).fill("senhaAdmin1");
  await admin.getByRole("button", { name: "Criar administrador" }).click();
  await expect(admin).toHaveURL("/");
  await expect(admin.getByText("Nenhum arquivo publicado ainda.")).toBeVisible();

  const resposta = await admin.request.get("/instalacao", { maxRedirects: 0 });
  expect(resposta.status()).toBe(307);
});

test("2. páginas recebem CSP com nonce e cabeçalhos de segurança", async () => {
  const r = await admin.request.get("/");
  const csp = r.headers()["content-security-policy"] ?? "";
  expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(csp).toContain("frame-ancestors 'none'");
  expect(r.headers()["x-frame-options"]).toBe("DENY");
});

test("3. admin cadastra usuários", async () => {
  await admin.goto("/admin/usuarios");
  for (const nome of ["Ana", "Bruno", "Carla"]) {
    await admin.getByLabel("Nome").fill(nome);
    await admin.getByLabel("E-mail").fill(`${nome.toLowerCase()}@empresa.com`);
    await admin.getByLabel("Senha inicial").fill(SENHA);
    await admin.getByRole("button", { name: "Criar usuário" }).click();
    await expect(admin.getByText(`Usuário ${nome} criado com sucesso.`)).toBeVisible();
  }
  await expect(admin.getByText("4 ativos / 4 total")).toBeVisible();
  await capturar(admin, "02-usuarios");
});

test("4. Ana envia um simulador privado compartilhado com Bruno e o HTML roda isolado", async ({ browser }) => {
  const ana = await entrar(browser, "ana@empresa.com");
  await ana.getByRole("link", { name: "+ Enviar arquivo" }).click();
  await ana.locator('input[type="file"]').setInputFiles(arquivo("simulador-de-credito.html", HTML_V1));
  await expect(ana.getByLabel("Título")).toHaveValue("simulador de credito");
  await ana.getByLabel("Título").fill("Simulador de crédito");
  await ana.locator("label", { hasText: "Simuladores" }).click();
  await expect(ana.getByText("Calculadoras e simulações interativas")).toBeVisible();
  await ana.getByRole("radio", { name: /Privado/ }).check();
  await ana.getByRole("checkbox", { name: /Bruno/ }).check();
  await capturar(ana, "03-envio");
  await ana.getByRole("button", { name: "Publicar arquivo" }).click();

  await expect(ana).toHaveURL(/\/arquivos\/[0-9a-f-]+$/);
  arquivoUrl = new URL(ana.url()).pathname;
  await expect(ana.getByRole("heading", { level: 1, name: "Simulador de crédito" })).toBeVisible();

  const frame = ana.frameLocator('iframe[title^="Simulador de crédito"]');
  await expect(frame.locator("#titulo")).toHaveText("Simulador v1");
  await expect(frame.locator("#isolamento")).toHaveText("isolado");
  await capturar(ana, "04-visualizador");
});

test("5. envio sem tag é recusado no navegador", async ({ browser }) => {
  const ana = await entrar(browser, "ana@empresa.com");
  await ana.goto("/arquivos/novo");
  await ana.locator('input[type="file"]').setInputFiles(arquivo("x.html", "<p>x</p>"));
  await ana.getByRole("button", { name: "Publicar arquivo" }).click();
  await expect(ana).toHaveURL("/arquivos/novo");
});

test("6. nova versão, visualização de versão antiga e restauração", async ({ browser }) => {
  const ana = await entrar(browser, "ana@empresa.com");
  await ana.goto(arquivoUrl);
  await ana.getByLabel("Arquivo da nova versão").setInputFiles(arquivo("v2.html", "<h1 id='titulo'>Simulador v2</h1>"));
  await ana.getByRole("button", { name: "Publicar nova versão" }).click();
  await expect(ana.getByText("Versão 2 publicada.")).toBeVisible();
  await expect(ana.frameLocator("iframe").locator("#titulo")).toHaveText("Simulador v2");

  await ana.getByRole("link", { name: "Visualizar" }).click();
  await expect(ana.getByText("Você está vendo a versão 1.")).toBeVisible();
  await expect(ana.frameLocator("iframe").locator("#titulo")).toHaveText("Simulador v1");

  ana.once("dialog", (d) => void d.accept());
  await ana.getByRole("button", { name: "Restaurar" }).click();
  await expect(ana.getByText("Versão 1 restaurada como versão 3.")).toBeVisible();
  await ana.goto(arquivoUrl);
  await expect(ana.frameLocator("iframe").locator("#titulo")).toHaveText("Simulador v1");
  await expect(ana.getByText("v3 · Ana")).toBeVisible();
});

test("7. Bruno (compartilhado) vê sem poder editar; Carla não vê", async ({ browser }) => {
  const bruno = await entrar(browser, "bruno@empresa.com");
  await expect(bruno.getByRole("heading", { name: "Simulador de crédito" })).toBeVisible();
  await bruno.goto(arquivoUrl);
  await expect(bruno.getByRole("button", { name: "Excluir" })).toHaveCount(0);
  await expect(bruno.getByRole("button", { name: "Publicar nova versão" })).toHaveCount(0);

  // "Meus HTML's" mostra só o que a própria pessoa enviou: o arquivo compartilhado não aparece.
  const nav = bruno.getByRole("navigation", { name: "Navegação principal" });
  await nav.getByRole("link", { name: "Meus HTML's" }).click();
  await expect(bruno).toHaveURL("/?escopo=meus");
  await expect(nav.getByRole("link", { name: "Meus HTML's" })).toHaveAttribute("aria-current", "page");
  await expect(bruno.getByText("Simulador de crédito")).toHaveCount(0);
  await nav.getByRole("link", { name: "Início" }).click();
  await expect(bruno).toHaveURL("/");
  await expect(nav.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  await expect(bruno.getByText("Simulador de crédito")).toBeVisible();

  const carla = await entrar(browser, "carla@empresa.com");
  await expect(carla.getByText("Simulador de crédito")).toHaveCount(0);
  await carla.goto(arquivoUrl);
  await expect(carla.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
});

test("8. galeria agrupa por tag e filtra", async ({ browser }) => {
  const ana = await entrar(browser, "ana@empresa.com");
  await ana.goto("/arquivos/novo");
  await ana.locator('input[type="file"]').setInputFiles(arquivo("vendas.html", "<h1>Vendas</h1>"));
  await ana.getByLabel("Título").fill("Painel de vendas");
  await ana.locator("label", { hasText: "Dados" }).click();
  await ana.getByRole("button", { name: "Publicar arquivo" }).click();
  await expect(ana).toHaveURL(/\/arquivos\//);

  await ana.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Meus HTML's" }).click();
  await expect(ana).toHaveURL("/?escopo=meus");
  await expect(ana.getByRole("heading", { level: 3, name: "Painel de vendas" })).toBeVisible();
  await expect(ana.getByRole("heading", { level: 3, name: "Simulador de crédito" })).toBeVisible();

  await ana.goto("/");
  await expect(ana.getByRole("heading", { level: 2, name: "Dados" })).toBeVisible();
  await expect(ana.getByRole("heading", { level: 2, name: "Simuladores" })).toBeVisible();
  await capturar(ana, "05-galeria");

  await ana.getByRole("link", { name: /Simuladores\s*1/ }).click();
  await expect(ana.getByText("Painel de vendas")).toHaveCount(0);
  await expect(ana.getByText("Simulador de crédito")).toBeVisible();
});

test("9. dono exclui; admin vê na lixeira e restaura", async ({ browser }) => {
  const ana = await entrar(browser, "ana@empresa.com");
  await ana.goto(arquivoUrl);
  ana.once("dialog", (d) => void d.accept());
  await ana.getByRole("button", { name: "Excluir" }).click();
  await expect(ana).toHaveURL("/");
  await expect(ana.getByText("Simulador de crédito")).toHaveCount(0);

  await admin.goto("/admin/arquivos?situacao=excluidos");
  await expect(admin.getByText("Simulador de crédito")).toBeVisible();
  await capturar(admin, "06-admin-arquivos");
  await admin.getByRole("button", { name: "Restaurar" }).click();
  // O item sai da lista de excluídos (a própria linha, com sua mensagem, deixa de existir).
  await expect(admin.getByText("Nenhum arquivo nesta situação.")).toBeVisible();

  await ana.reload();
  await expect(ana.getByText("Simulador de crédito")).toBeVisible();
});

test("10. login é bloqueado após 5 tentativas erradas", async ({ browser }) => {
  const page = await novaPagina(browser);
  await page.goto("/login");
  // Espera cada POST terminar: o React reinicia o formulário ao concluir a action.
  const tentar = async (senha: string) => {
    await page.getByLabel("E-mail").fill("carla@empresa.com");
    await page.getByLabel("Senha").fill(senha);
    await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), page.getByRole("button", { name: "Entrar" }).click()]);
  };
  for (let i = 0; i < 5; i++) {
    await tentar("senhaErrada");
    await expect(page.locator("form").getByRole("alert")).toHaveText("E-mail ou senha inválidos.");
    // Um erro não pode apagar o que a pessoa digitou.
    await expect(page.getByLabel("E-mail")).toHaveValue("carla@empresa.com");
  }
  await tentar(SENHA);
  await expect(page.locator("form").getByRole("alert")).toHaveText(/Muitas tentativas de entrada/);
});

test("11. admin migra os dados para outro banco pela tela de configurações", async () => {
  await admin.goto("/admin/configuracoes");
  await expect(admin.getByText("SQLite", { exact: true })).toBeVisible();
  await capturar(admin, "07-configuracoes");

  await admin.getByLabel("Caminho do arquivo").fill(path.resolve(".e2e/migrado.sqlite"));
  await admin.getByRole("button", { name: "Testar conexão" }).click();
  await expect(admin.getByText("Conexão bem-sucedida.")).toBeVisible();

  admin.once("dialog", (d) => void d.accept());
  await admin.getByRole("button", { name: "Salvar e aplicar" }).click();
  await expect(admin.getByText(/Configuração aplicada\. Dados copiados para o novo banco\. 4 conteúdo\(s\) copiado\(s\)\./)).toBeVisible();

  await admin.reload();
  await expect(admin.getByText("migrado.sqlite")).toBeVisible();
  await admin.goto("/");
  await expect(admin.getByText("Simulador de crédito")).toBeVisible();
  await admin.getByText("Simulador de crédito").click();
  await expect(admin.frameLocator("iframe").locator("#titulo")).toHaveText("Simulador v1");
});

test("12. nenhuma violação de CSP no console durante a jornada", () => {
  expect(errosCsp).toEqual([]);
});
