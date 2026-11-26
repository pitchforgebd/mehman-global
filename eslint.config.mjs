import tseslint from "typescript-eslint";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

/**
 * Flat config. eslint-config-next 16 ships native flat-config arrays, so the
 * @eslint/eslintrc FlatCompat bridge is not needed (and crashes under ESLint 10).
 *
 * Project rules come from docs/15 section 9 and are wired up now rather than
 * later, so the bans are enforced from the first line of real code.
 */
export default tseslint.config(
  {
    ignores: [
      ".next/**",
      "dist/**",
      "coverage/**",
      "node_modules/**",
      "src/generated/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },

  ...nextCoreWebVitals,
  ...nextTypescript,
  ...tseslint.configs.recommendedTypeChecked,

  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      /* docs/15 section 1 */
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],

      /* docs/14 Definition of Done — no stray logging in shipped code */
      "no-console": ["error", { allow: ["warn", "error"] }],

      /* docs/15 section 9 — banned APIs.
         The JSON-LD component is the single allowed dangerouslySetInnerHTML site
         (docs/04 section 8) and must opt out with an eslint-disable + reason. */
      "no-restricted-syntax": [
        "error",
        {
          selector: "MemberExpression[property.name='$queryRawUnsafe']",
          message: "$queryRawUnsafe is banned (docs/07 section 5). Use tagged $queryRaw.",
        },
        {
          selector: "MemberExpression[property.name='$executeRawUnsafe']",
          message: "$executeRawUnsafe is banned (docs/07 section 5). Use tagged $executeRaw.",
        },
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            "dangerouslySetInnerHTML is banned (docs/04 section 8). Only the escaped JSON-LD component may opt out, with an eslint-disable comment stating why.",
        },
      ],

      /* docs/15 section 9 + docs/02 section 5 — banned imports */
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "lucide-react",
              message:
                "Lucide is banned (docs/02 section 5). Use the Phosphor registry in src/icons/registry.ts.",
            },
          ],
        },
      ],
    },
  },

  /* docs/01 section 2 — the public UI never reaches into the server or Prisma.
     It reads only through the src/content contract. */
  {
    files: [
      "src/components/site/**",
      "src/components/ui/**",
      "src/components/motion/**",
      "src/sections/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/*", "@/server", "@/generated/prisma", "@/generated/prisma/*"],
              message:
                "Public UI must not import Prisma or src/server/* (CLAUDE.md non-negotiable 2). Read through the src/content contract.",
            },
          ],
          paths: [
            {
              name: "lucide-react",
              message: "Lucide is banned (docs/02 section 5). Use the Phosphor registry.",
            },
          ],
        },
      ],
    },
  },

  /* Root config files sit outside the TypeScript project service that the
     type-aware rules need. `tsc --noEmit` still checks them in full, so nothing
     goes unverified — only the lint rules that require type information are
     switched off here. */
  {
    files: ["**/*.{js,mjs,cjs}", "*.config.mts"],
    extends: [tseslint.configs.disableTypeChecked],
  },

  /* Config files and scripts run in Node and legitimately log. */
  {
    files: ["*.config.{ts,mts,mjs,js}", "prisma/seed.ts", "scripts/**", "tests/**"],
    rules: {
      "no-console": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
    },
  },

  prettier,
);
