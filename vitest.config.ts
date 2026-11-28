import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["tests/**/*.test.ts"], exclude: ["tests/integracao/**", "e2e/**"] },
      },
      {
        // PostgreSQL e MongoDB reais (embedded-postgres + mongodb-memory-server).
        extends: true,
        test: {
          name: "integracao",
          include: ["tests/integracao/**/*.test.ts"],
          globalSetup: ["tests/integracao/setup.ts"],
          testTimeout: 60_000,
          hookTimeout: 180_000,
          fileParallelism: false,
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/services/**", "src/repositories/**", "src/validations/**", "src/storage/**"],
      // Dependem do runtime do Next (cookies(), server-only): cobertos pelo E2E (Playwright).
      exclude: ["src/lib/auth.ts", "src/lib/servicos.ts"],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
