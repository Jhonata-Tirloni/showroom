import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORTA = 3200;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORTA}`,
    locale: "pt-BR",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Build de produção + banco SQLite novo em .e2e/ (não toca em data/).
    command: `node e2e/preparar.mjs && npm run build && npx next start -p ${PORTA}`,
    url: `http://localhost:${PORTA}/login`,
    timeout: 240_000,
    reuseExistingServer: false,
    env: {
      SHOWROOM_CONFIG: path.resolve(".e2e/config.json"),
      SESSAO_SEGREDO: "segredo-e2e-com-mais-de-trinta-e-dois-caracteres",
    },
  },
});
