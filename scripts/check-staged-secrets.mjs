/**
 * Pre-commit guard: refuse to commit an environment file.
 *
 * Written in Node rather than shell because lefthook runs hook commands through
 * the platform's default shell — cmd.exe on Windows — where a bash `if` block is
 * a syntax error (exit 2) and the guard would silently never run.
 *
 * Committing .env is the single most expensive mistake available in this repo:
 * it holds APP_ENCRYPTION_KEY, SESSION_SECRET, CRON_SECRET and DATABASE_URL.
 */
import { execFileSync } from "node:child_process";

const BLOCKED = /(^|\/)(\.env|\.env\.[^/]*|\.deploy\.env)$/;
const ALLOWED = /(^|\/)(\.env\.example|\.deploy\.env\.example)$/;

const staged = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACM"], {
  encoding: "utf8",
})
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);

const offenders = staged.filter((file) => BLOCKED.test(file) && !ALLOWED.test(file));

if (offenders.length > 0) {
  console.error("Refusing to commit environment file(s):");
  for (const file of offenders) console.error(`  ${file}`);
  console.error("");
  console.error("Secrets belong in the cPanel Setup Node.js App panel, never in git.");
  console.error("If this is intentional and the file holds no secrets, use --no-verify.");
  process.exit(1);
}
