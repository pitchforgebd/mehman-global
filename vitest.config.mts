import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Vite resolves the `@/*` alias from tsconfig.json natively; the
    // vite-tsconfig-paths plugin is no longer needed.
    tsconfigPaths: true,
    alias: {
      // `server-only` throws unless it was resolved through React's
      // `react-server` condition, which only a Next build does. A server
      // module cannot be unit-tested with it in place, and removing the import
      // from the source would remove the guard that keeps that module out of
      // a client bundle — so the runner gets an empty stand-in instead.
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // Playwright specs live in tests/e2e and are run by `pnpm test:e2e`.
    // `.tsx` as well as `.ts`: `tests/unit/section-editor.test.tsx` renders
    // `SectionEditor` with `react-dom/server` to catch a per-type crash
    // before it reaches a browser (docs/14, Phase 7a Stage 2 acceptance).
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/**/*.ts"],
      exclude: ["src/generated/**", "src/**/*.d.ts"],
      // docs/14, Phase 2 acceptance: every section schema is exercised. They
      // are declarative, so this is cheap to hold — what earns it is the
      // assertion in tests/unit/sections.test.ts that each type's defaults
      // and fixtures both parse. A new section type that nothing renders or
      // tests fails the build here rather than shipping unvalidated.
      thresholds: {
        "src/sections/**/schema.ts": {
          lines: 100,
          statements: 100,
          functions: 100,
          branches: 100,
        },
      },
    },
  },
});
