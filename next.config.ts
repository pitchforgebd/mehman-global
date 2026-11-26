import type { NextConfig } from "next";

/**
 * Netlify sets NETLIFY=true in its build image. Its adapter builds and serves
 * the ordinary `.next` output, so the standalone server cPanel needs is not
 * just unnecessary there, it is a second copy of the whole app inside the
 * artefact (D-082). cPanel is unaffected: nothing else sets this.
 */
const onNetlify = process.env.NETLIFY === "true";

const nextConfig: NextConfig = {
  /* docs/13 — Passenger runs the standalone server (`server.js`) on cPanel. */
  ...(onNetlify ? {} : { output: "standalone" as const }),

  /* docs/07 section 8 — do not advertise the framework. */
  poweredByHeader: false,

  /* docs/12 section 4 — Next compresses its own responses. */
  compress: true,

  /* docs/01 section 4 — Cache Components ("use cache" + cacheTag + cacheLife).
     Stabilised in Next 16 and moved out of `experimental`. Requires the Node.js
     runtime, so no route may export `runtime`. `partialPrefetching` must be set
     explicitly alongside it or Next logs a warning. */
  cacheComponents: true,
  partialPrefetching: true,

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
  typescript: { ignoreBuildErrors: false },

  /* docs/11 section 3 — public media URLs stay clean; the route handler lands in Phase 4. */
  rewrites() {
    return Promise.resolve([{ source: "/media/:path*", destination: "/api/media/:path*" }]);
  },
};

export default nextConfig;
