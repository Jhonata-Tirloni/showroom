import { expect, test, type Page } from "@playwright/test";

/** Roda depois de jornada.spec.ts (mesmo servidor e banco): a aplicação já está instalada. */
test.describe.configure({ mode: "serial" });

const CLARO = "rgb(244, 242, 238)"; // --color-papel no tema claro
const ESCURO = "rgb(18, 18, 17)"; // --color-papel no tema escuro

const fundo = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test("sem escolha salva, segue o tema do sistema", async ({ browser }) => {
  for (const [esquema, esperado] of [["dark", ESCURO], ["light", CLARO]] as const) {
    const page = await (await browser.newContext({ colorScheme: esquema })).newPage();
    await page.goto("/login");
    expect(await fundo(page)).toBe(esperado);
  }
});

test("com o sistema escuro, a pessoa muda para o tema claro e a escolha é lembrada", async ({ browser }) => {
  const contexto = await browser.newContext({ colorScheme: "dark" });
  const page = await contexto.newPage();
  await page.goto("/login");
  expect(await fundo(page)).toBe(ESCURO);

  await page.getByRole("button", { name: "Mudar para tema claro" }).click();
  await expect.poll(() => fundo(page)).toBe(CLARO);
  await expect(page.getByRole("button", { name: "Mudar para tema escuro" })).toBeVisible();

  // Recarregar e navegar: o servidor já entrega o tema claro (cookie), sem piscar o escuro.
  await page.reload();
  expect(await fundo(page)).toBe(CLARO);
  const html = await (await page.request.get("/login")).text();
  expect(html).toMatch(/<html[^>]*data-tema="claro"/);

  // Dentro da aplicação, o botão também está no cabeçalho.
  await page.getByLabel("E-mail").fill("admin@empresa.com");
  await page.getByLabel("Senha").fill("senhaAdmin1");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/");
  expect(await fundo(page)).toBe(CLARO);
  await page.getByRole("button", { name: "Mudar para tema escuro" }).click();
  await expect.poll(() => fundo(page)).toBe(ESCURO);
});

test("a escolha escura vale mesmo com o sistema claro", async ({ browser }) => {
  const contexto = await browser.newContext({ colorScheme: "light" });
  const page = await contexto.newPage();
  await page.goto("/login");
  await page.getByRole("button", { name: "Mudar para tema escuro" }).click();
  await expect.poll(() => fundo(page)).toBe(ESCURO);
  await page.reload();
  expect(await fundo(page)).toBe(ESCURO);
});
