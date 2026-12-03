/**
 * Build the drag-and-drop zip — docs/13 section 10, D-084.
 *
 * A zip dropped on Netlify is served as static files: Netlify runs no build,
 * so no adapter runs and nothing can execute per request. That means
 * `output: "export"`, which this script drives with `STATIC_EXPORT=1`.
 *
 * Two routes cannot survive that and are handled here rather than in the
 * config, because **metadata routes ignore `pageExtensions`** — Next matches
 * `robots.ts` and `sitemap.ts` by filename, so the `*.server.ts` trick that
 * keeps `/api/health` out of this build does not work on them, and
 * `output: "export"` refuses both without `export const dynamic`, which
 * `cacheComponents` forbids in every other build.
 *
 * So they are moved aside for the duration of the build and put back
 * afterwards. That is a source tree mutation, which is worth being nervous
 * about, so: the originals go to a backup directory, the restore runs in a
 * `finally`, and a crashed run is detected and repaired the next time this
 * script starts.
 *
 * Takes the site URL as an argument or as `APP_URL`:
 *
 *     pnpm build:static https://your-site.netlify.app
 *
 * The preview gets its own `robots.txt` instead, and it is not the production
 * one. A preview should be refused by every crawler — the real rules allow
 * crawling and rely on a `noindex` tag, which is right for the live site and
 * wrong for a copy of it.
 */
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";

import { verifyZip, zipDirectory } from "./lib/zip.mjs";

const root = process.cwd();
const out = join(root, "out");
const backup = join(root, ".static-build-backup");
const zip = join(root, "deploy", "mehman-static.zip");

/**
 * Routes that cannot exist in an export, moved aside while it runs.
 *
 * `icon.tsx`, `apple-icon.tsx` and `manifest.ts` joined this list in
 * Phase 9a, once all three started reading settings: a generator route and
 * a static file cannot both occupy the same Next convention slot, so there
 * is no static fallback left in `public/`/`app/` for this build to fall
 * back to — it ships with no favicon, Apple touch icon or manifest at all,
 * the same way it already ships with no sitemap.
 */
const MOVED = [
  "src/app/robots.ts",
  "src/app/sitemap.ts",
  "src/app/icon.tsx",
  "src/app/apple-icon.tsx",
  "src/app/manifest.ts",
];

function fail(message) {
  console.error(`\n  ${message}\n`);
  process.exit(1);
}

/** A previous run that died before its `finally` left these behind. */
function repairCrashedRun() {
  if (!existsSync(backup)) return;
  for (const file of readdirSync(backup)) {
    const target = MOVED.find((m) => m.endsWith(`/${file}`));
    if (target && !existsSync(join(root, target))) {
      renameSync(join(backup, file), join(root, target));
      console.log(`  restored ${target} from an interrupted run`);
    }
  }
  rmSync(backup, { recursive: true, force: true });
}

function moveAside() {
  mkdirSync(backup, { recursive: true });
  for (const file of MOVED) {
    const from = join(root, file);
    if (!existsSync(from)) fail(`${file} is missing — the tree is not in a state to build from.`);
    renameSync(from, join(backup, file.split("/").pop()));
  }
}

function putBack() {
  if (!existsSync(backup)) return;
  for (const file of MOVED) {
    const name = file.split("/").pop();
    const from = join(backup, name);
    if (existsSync(from)) renameSync(from, join(root, file));
  }
  rmSync(backup, { recursive: true, force: true });
}

function directorySize(dir) {
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    bytes += entry.isDirectory() ? directorySize(path) : statSync(path).size;
  }
  return bytes;
}

// ── 1. The one thing that cannot be guessed ──────────────────────────────────
//
// Every canonical, Open Graph and sitemap URL is baked into these files at
// build time. A static export cannot read an environment variable later, so a
// wrong value here ships a site that points at the wrong host.
// An argument or the environment. The argument exists because
// `APP_URL=... pnpm build:static` is Bash syntax that PowerShell rejects
// outright, and PowerShell is where this is most likely to be run.
const appUrl = process.argv[2] ?? process.env.APP_URL;
if (!appUrl) {
  fail(
    "The site URL is required, with no trailing slash.\n" +
      "  It is baked into every canonical and share URL and cannot be changed afterwards.\n\n" +
      "  Any shell:\n" +
      "    pnpm build:static https://your-site.netlify.app\n\n" +
      "  Or from the environment (Bash):\n" +
      "    APP_URL=https://your-site.netlify.app pnpm build:static",
  );
}
if (!/^https?:\/\//.test(appUrl)) fail(`The site URL must start with https://  — got: ${appUrl}`);
if (appUrl.endsWith("/")) fail(`The site URL must not end with a trailing slash: ${appUrl}`);

console.log(`\n  Building the static site for ${appUrl}\n`);

repairCrashedRun();
rmSync(out, { recursive: true, force: true });

try {
  moveAside();
  execFileSync("pnpm", ["exec", "next", "build"], {
    stdio: "inherit",
    shell: true,
    env: {
      ...process.env,
      STATIC_EXPORT: "1",
      DEPLOY_PROFILE: "preview",
      CONTENT_SOURCE: "fixtures",
      NODE_ENV: "production",
      APP_URL: appUrl,
    },
  });
} finally {
  putBack();
}

if (!existsSync(join(out, "index.html"))) fail("The export produced no index.html.");

// ── 2. The styleguide is a development route ────────────────────────────────
//
// It 404s in production on the server builds. An export has no server to make
// that decision, so the files simply do not ship.
for (const entry of readdirSync(out)) {
  if (entry.startsWith("_styleguide")) rmSync(join(out, entry), { recursive: true, force: true });
}

// ── 3. A preview is not for crawlers ────────────────────────────────────────
writeFileSync(
  join(out, "robots.txt"),
  [
    "# Preview build. This is a copy of the site, not the site.",
    "# The live rules are generated by src/app/robots.ts and allow crawling;",
    "# a copy must not be indexed alongside the original at all.",
    "User-Agent: *",
    "Disallow: /",
    "",
  ].join("\n"),
);

// ── 4. Headers, since there is no proxy.ts in a static deploy ───────────────
cpSync(join(root, "deploy", "netlify-static.toml"), join(out, "netlify.toml"));

// ── 5. Zip it ───────────────────────────────────────────────────────────────
mkdirSync(join(root, "deploy"), { recursive: true });
rmSync(zip, { force: true });

// Written by hand rather than shelled out to a tool — see scripts/lib/zip.mjs
// for why none of the obvious ones worked here. `verifyZip` reads the archive
// back: the first version of this script shipped a tar named `.zip` and only
// Netlify noticed.
const entries = zipDirectory(out, zip);
verifyZip(zip, entries);

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
console.log(
  [
    "",
    `  ${entries} files, ${mb(directorySize(out))} unpacked`,
    `  ${relative(root, zip)}  ${mb(statSync(zip).size)}  (verified zip)`,
    "",
    "  Drop it on Netlify: Sites -> Add new site -> Deploy manually.",
    "",
  ].join("\n"),
);
