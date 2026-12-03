import type { NextConfig } from "next";

/**
 * Netlify sets NETLIFY=true in its build image. Its adapter builds and serves
 * the ordinary `.next` output, so the standalone server cPanel needs is not
 * just unnecessary there, it is a second copy of the whole app inside the
 * artefact (D-082). cPanel is unaffected: nothing else sets this.
 */
const onNetlify = process.env.NETLIFY === "true";

/**
 * The drag-and-drop build (D-084). A dropped zip is served as static files —
 * Netlify runs no build, so no adapter runs — which means `output: "export"`
 * and no route that has to execute per request.
 *
 * Those routes are not deleted, they are named `*.server.ts`. `pageExtensions`
 * below includes that suffix in every other build and omits it here, so one
 * tree produces both artefacts and a server-only route cannot be forgotten
 * about: it is either a route or it is not compiled at all.
 */
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  /* docs/13 — Passenger runs the standalone server (`server.js`) on cPanel. */
  ...(staticExport
    ? { output: "export" as const }
    : onNetlify
      ? {}
      : { output: "standalone" as const }),

  /* Which files count as routes. `*.server.ts` is a route in every build but
     the export; `*.static.ts` only in the export. That is what lets one tree
     produce both artefacts: `/api/health` cannot be exported at all, and the
     metadata routes need opposite configuration in the two modes.

     Order matters. Next matches in sequence, so a bare "ts" first would claim
     `robots.server.ts` as a route called `robots.server`. */
  pageExtensions: staticExport
    ? ["static.tsx", "static.ts", "tsx", "ts"]
    : ["server.tsx", "server.ts", "tsx", "ts"],

  /* One import, two implementations (D-084). The cached one needs Cache
     Components, which the export turns off; the static one is a plain read.
     An alias rather than a runtime branch, because `"use cache"` is a compiler
     directive — a file containing it fails to build wherever the feature is
     off, whether or not anything calls it. */
  ...(staticExport
    ? {
        turbopack: {
          resolveAlias: {
            "@/lib/copyright-year": "./src/lib/copyright-year.static.ts",
            /* The database source is cached loaders, so every one of them is a
               `"use cache"` function. `src/content/index.ts` imports it in both
               builds — that file is the switch — so the export compiles it even
               though it runs on fixtures. The stub throws (D-093). */
            "@/content/sources/database": "./src/content/sources/database.static.ts",
          },
        },
      }
    : {}),

  /* `forbidden()` and its `forbidden.tsx` boundary — docs/07 section 4, D-105.
     An admin page whose permission check throws reaches the generic error
     boundary, and a streamed error page answers **200**: the content is not
     rendered, but the status says the request succeeded, which is wrong for a
     reader, for a log and for anything watching. `forbidden()` is the
     interrupt Next provides for exactly this, and it carries a real 403. */
  experimental: { authInterrupts: true },

  /* docs/07 section 8 — do not advertise the framework. */
  poweredByHeader: false,

  /* docs/12 section 4 — Next compresses its own responses. */
  compress: true,

  /* docs/01 section 4 — Cache Components ("use cache" + cacheTag + cacheLife).
     Stabilised in Next 16 and moved out of `experimental`. Requires the Node.js
     runtime, so no route may export `runtime`. `partialPrefetching` must be set
     explicitly alongside it or Next logs a warning. */
  /* Off for the static export (D-084). Cache Components is a server-runtime
     feature and an export has no server; worse, with it on Next asks the
     metadata routes for `export const dynamic` and Cache Components itself
     forbids that word, so the two cannot both be satisfied. Nothing is lost:
     every page in an export is baked at build time, which is what the caching
     was for. */
  cacheComponents: !staticExport,
  partialPrefetching: !staticExport,

  /* docs/11 section 4 — media is served from STORAGE_DIR as pre-generated WebP
     variants, so next/image uses a custom loader instead of the built-in
     optimiser (which would need sharp — banned by docs/02 section 6). */
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },

  /* sharp is an optional dependency of Next and is traced into the standalone
     bundle even though `loader: "custom"` disables the built-in optimiser that
     would use it. It is a platform-specific native binary, so a bundle built on
     Windows or macOS would carry the wrong .node file to the Linux host and
     break the deploy. Excluding it keeps CLAUDE.md non-negotiable 3 true and
     keeps the CI native-module scan green. */
  outputFileTracingExcludes: {
    "*": [
      "node_modules/sharp/**",
      "node_modules/@img/**",
      "node_modules/.pnpm/sharp@*/**",
      "node_modules/.pnpm/@img+*/**",
    ],
  },

  // Next 16 removed `next lint` (docs/02 section 5), so there is no `eslint`
  // config key any more: linting is its own CI step via the ESLint CLI.
  //
  // The static export points `next build`'s own type check at a second
  // tsconfig that excludes `tests/` (Phase 9a). That check walks every file
  // tsconfig's `include` reaches, tests included, and `tests/unit/manifest.test.ts`
  // imports `@/app/manifest` directly — a file `scripts/build-static.mjs`'s
  // own `MOVED` list has just renamed out of the tree for the duration of
  // this one build. `pnpm typecheck` and the standalone build are
  // untouched: both still check every test, since only the static export
  // ever makes a route file briefly not exist on disk.
  typescript: {
    ignoreBuildErrors: false,
    ...(staticExport ? { tsconfigPath: "tsconfig.static.json" } : {}),
  },

  /* docs/11 section 3 — public media URLs stay clean; the route handler lands in Phase 4. */
  ...(staticExport
    ? {}
    : {
        rewrites() {
          return Promise.resolve([{ source: "/media/:path*", destination: "/api/media/:path*" }]);
        },
      }),
};

export default nextConfig;
