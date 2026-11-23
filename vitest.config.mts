import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Vite resolves the `@/*` alias from tsconfig.json natively; the
    // vite-tsconfig-paths plugin is no longer needed.
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    // Playwright specs live in tests/e2e and are run by `pnpm test:e2e`.
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/**/*.ts"],
      exclude: ["src/generated/**", "src/**/*.d.ts"],
    },
  },
});
