import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/services/**", "src/repositories/**", "src/validations/**", "src/storage/**"],
      // auth.ts depende de cookies() do Next: coberto pelo E2E da fase 6.
      exclude: ["src/lib/auth.ts"],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
