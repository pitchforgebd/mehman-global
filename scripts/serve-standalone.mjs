/**
 * Run the standalone server — the exact artefact Passenger runs on cPanel.
 *
 * `next start` does not work with `output: "standalone"` (Next says so itself),
 * and testing a server we never deploy is testing the wrong thing. The
 * standalone output does not include `.next/static` or `public`, so those are
 * copied in first, exactly as deploy/build-cpanel.sh does for the real bundle.
 */
import { cpSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { isAbsolute, join, resolve } from "node:path";

const root = process.cwd();
const standalone = join(root, ".next", "standalone");

if (!existsSync(join(standalone, "server.js"))) {
  console.error("No standalone build found. Run `pnpm build` first.");
  process.exit(1);
}

cpSync(join(root, ".next", "static"), join(standalone, ".next", "static"), { recursive: true });
if (existsSync(join(root, "public"))) {
  cpSync(join(root, "public"), join(standalone, "public"), { recursive: true });
}

/**
 * The server runs with its cwd inside `.next/standalone`, which is what Next
 * requires. A relative `STORAGE_DIR` — `./storage` in `.env` — would then
 * resolve to `.next/standalone/storage`, an empty folder that a build wipes,
 * and every upload would 404 in a way that looks like a bug in the serving
 * route. On the host the value is absolute and none of this applies, so it is
 * made absolute here rather than banning the relative form that dev uses.
 */
const env = { ...process.env };
if (!env.STORAGE_DIR && existsSync(join(root, ".env"))) {
  // Next loads `.env` itself, from whatever its cwd is, so the shell that
  // started this script has not seen the value yet. Reading the file here is
  // what makes the next two lines able to act on it.
  process.loadEnvFile(join(root, ".env"));
  env.STORAGE_DIR = process.env.STORAGE_DIR;
}
if (env.STORAGE_DIR && !isAbsolute(env.STORAGE_DIR)) {
  env.STORAGE_DIR = resolve(root, env.STORAGE_DIR);
}

const child = spawn(process.execPath, ["server.js"], {
  cwd: standalone,
  stdio: "inherit",
  env,
});

child.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
