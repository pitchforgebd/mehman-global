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

const root = process.cwd();
const out = join(root, "out");
const backup = join(root, ".static-build-backup");
const zip = join(root, "deploy", "mehman-static.zip");

/** Routes that cannot exist in an export, moved aside while it runs. */
const MOVED = ["src/app/robots.ts", "src/app/sitemap.ts"];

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
const appUrl = process.env.APP_URL;
if (!appUrl) {
  fail(
    "APP_URL is required, with no trailing slash.\n" +
      "  It is baked into every canonical and share URL and cannot be changed after the build.\n\n" +
      "    APP_URL=https://your-site.netlify.app pnpm build:static",
  );
}
if (appUrl.endsWith("/")) fail("APP_URL must not end with a trailing slash.");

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

// `tar -a` on Windows is bsdtar, which infers zip from the extension. Not
// PowerShell's Compress-Archive: Next names its navigation payloads things
// like `__next.!KHNpdGUp/blog/$d$slug/__PAGE__.txt`, and Compress-Archive
// throws trying to open them.
// The archive path is relative on purpose. tar reads `C:\...` as a remote
// host spec — the colon — and fails with status 128 and no message.
const zipFromOut = join("..", "deploy", "mehman-static.zip");

if (process.platform === "win32") {
  execFileSync("tar", ["-a", "-cf", zipFromOut, "."], { cwd: out, stdio: "inherit" });
} else {
  execFileSync("zip", ["-rq", zipFromOut, "."], { cwd: out, stdio: "inherit" });
}

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
console.log(
  [
    "",
    `  ${readdirSync(out).length} entries, ${mb(directorySize(out))} unpacked`,
    `  ${relative(root, zip)}  ${mb(statSync(zip).size)}`,
    "",
    "  Drop it on Netlify: Sites -> Add new site -> Deploy manually.",
    "",
  ].join("\n"),
);
