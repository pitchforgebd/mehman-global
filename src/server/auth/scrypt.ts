/**
 * scrypt password hashing — docs/07 section 2, docs/02 line 38.
 *
 * **No `import "server-only"` here, and that is deliberate** — the same
 * exception `permissions.ts` makes, for the same reason. `prisma/seed.ts` is a
 * plain Node script run by tsx, not a module in a Next build, and the
 * `server-only` package throws on import outside one. The seed creates the
 * first Super Admin (docs/13 line 74), so it has to hash a password.
 *
 * Nothing is lost by leaving the guard off: this file imports `node:crypto`,
 * which a client bundle cannot resolve, so the build fails anyway if it is ever
 * reached from the browser. `@/server/auth/password` re-exports all of it and
 * does carry the guard, and that is what application code imports.
 */
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { promisify } from "node:util";

/**
 * `promisify` resolves to scrypt's three-argument overload, which drops the
 * options object — and the options are where the cost parameters live, so the
 * shape is written out rather than inferred.
 */
const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
) => Promise<Buffer>;

/**
 * Password hashing and policy — docs/07 section 2, docs/02 line 38.
 *
 * `node:crypto` scrypt, because argon2 and bcrypt are native modules and
 * CLAUDE.md non-negotiable 3 bans those: the host has no build toolchain, and a
 * binary compiled here would be the wrong one there.
 *
 * Parameters `N=32768, r=8, p=3` cost about 32 MiB and 100-200 ms per hash.
 * `N=2^17` is the usual OWASP figure and needs 128 MiB, which a shared host
 * will not give a Passenger worker. The rate limiter is what keeps the cost
 * from becoming a denial-of-service vector, which is why it exists.
 *
 * Stored as `scrypt$N$r$p$<salt b64>$<hash b64>` so the parameters travel with
 * the hash: verification uses the parameters the hash was made with, and
 * `needsRehash` can say when a login should quietly upgrade it.
 */
type ScryptParams = { N: number; r: number; p: number };

const PARAMS: ScryptParams = { N: 32768, r: 8, p: 3 };
const KEY_BYTES = 64;
const SALT_BYTES = 16;

/**
 * Node's default `maxmem` is 32 MiB and the check is `128 * N * r < maxmem`,
 * which these parameters hit exactly — so without this the hash throws
 * `memory limit exceeded` rather than being merely slow.
 */
const MAXMEM = 64 * 1024 * 1024;

async function derive(password: string, salt: Buffer, params: ScryptParams): Promise<Buffer> {
  return await scryptAsync(password.normalize("NFKC"), salt, KEY_BYTES, {
    N: params.N,
    r: params.r,
    p: params.p,
    maxmem: MAXMEM,
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await derive(password, salt, PARAMS);
  return [
    "scrypt",
    PARAMS.N,
    PARAMS.r,
    PARAMS.p,
    salt.toString("base64"),
    hash.toString("base64"),
  ].join("$");
}

type Parsed = { params: ScryptParams; salt: Buffer; hash: Buffer };

function parse(stored: string): Parsed | null {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return null;

  const [, nRaw, rRaw, pRaw, saltB64, hashB64] = parts as [
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  const N = Number(nRaw);
  const r = Number(rRaw);
  const p = Number(pRaw);
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p)) return null;
  // A hash claiming parameters larger than this build will spend memory on is
  // refused rather than attempted: an attacker who can write to the users table
  // could otherwise turn one login into a 2 GiB allocation.
  if (128 * N * r >= MAXMEM) return null;

  return {
    params: { N, r, p },
    salt: Buffer.from(saltB64, "base64"),
    hash: Buffer.from(hashB64, "base64"),
  };
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parse(stored);
  if (!parsed) return false;

  const candidate = await derive(password, parsed.salt, parsed.params);
  if (candidate.length !== parsed.hash.length) return false;
  return timingSafeEqual(candidate, parsed.hash);
}

/** True when the stored hash was made with parameters this build has moved on from. */
export function needsRehash(stored: string): boolean {
  const parsed = parse(stored);
  if (!parsed) return true;
  return (
    parsed.params.N !== PARAMS.N || parsed.params.r !== PARAMS.r || parsed.params.p !== PARAMS.p
  );
}

/**
 * A hash to compare against when the email does not exist — docs/07 section 2.
 *
 * Every login failure has to cost the same, or the response time answers "is
 * this address registered?", which is half of a credential-stuffing run.
 *
 * **Written down rather than generated on first use.** The first version built
 * it lazily, and a measurement showed what that costs: the first unknown-email
 * attempt in a process took 2,038 ms against 922 ms for a known address, since
 * it paid for two hashes instead of one. Warm, the two paths matched to within
 * 8 ms (904 vs 896) — but a worker is cold exactly when an attacker starts.
 *
 * The plaintext behind this hash was 24 random bytes and was never recorded, so
 * the constant is not a usable credential. It only has to make `verifyPassword`
 * do one real derivation, which is the whole job.
 */
const DUMMY_HASH =
  "scrypt$32768$8$3$HijBWPZVSwhV8IASlrp9uA==$wsnjVwllxQHzN6FvxJKfzLKUkRKByDTJSBl7lK3mE5yBaww3Ft+lkO980t293THsdjYOVX9WQU04dTxU8ePmXg==";

export async function verifyAgainstDummy(password: string): Promise<void> {
  await verifyPassword(password, DUMMY_HASH);
}
