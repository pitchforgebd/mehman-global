import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The security core — docs/07 sections 2, 3, 9 and 10.
 *
 * `env.ts` parses at module load and throws when anything is missing, so these
 * modules can only be imported after a complete environment is in place.
 */
let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
  vi.resetModules();
});

afterAll(() => {
  process.env = previousEnv;
  vi.resetModules();
});

const crypto = () => import("@/server/security/crypto");
const hashing = () => import("@/server/security/hashing");
const password = () => import("@/server/auth/password");

describe("encryptSecret / decryptSecret", () => {
  it("round-trips a secret", async () => {
    const { encryptSecret, decryptSecret } = await crypto();

    const value = "smtp-password-with-ünicode-and-a-:-colon";
    expect(decryptSecret(encryptSecret(value))).toBe(value);
  });

  it("produces a different ciphertext each time", async () => {
    const { encryptSecret } = await crypto();

    // A fresh IV per call. Without one, two users with the same SMTP password
    // would have identical rows, which is itself a disclosure.
    expect(encryptSecret("same input")).not.toBe(encryptSecret("same input"));
  });

  it("carries its version and four parts", async () => {
    const { encryptSecret, isEncrypted } = await crypto();

    const encrypted = encryptSecret("x");
    expect(encrypted.startsWith("v1:")).toBe(true);
    expect(encrypted.split(":")).toHaveLength(4);
    expect(isEncrypted(encrypted)).toBe(true);
    expect(isEncrypted("plain text the form sent back")).toBe(false);
  });

  it("refuses a tampered ciphertext instead of returning nonsense", async () => {
    const { encryptSecret, decryptSecret } = await crypto();

    const parts = encryptSecret("the real secret").split(":");
    const flipped = Buffer.from(parts[3] as string, "base64");
    flipped[0] = (flipped[0] ?? 0) ^ 0xff;
    const tampered = [parts[0], parts[1], parts[2], flipped.toString("base64")].join(":");

    // This is the whole reason the cipher is GCM rather than CBC.
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it("refuses an unknown format", async () => {
    const { decryptSecret } = await crypto();

    expect(() => decryptSecret("v9:a:b:c")).toThrow(/understands/);
    expect(() => decryptSecret("not encrypted at all")).toThrow();
  });
});

describe("hashing", () => {
  it("hashes an IP with the salt, not bare", async () => {
    const { hashIp, sha256Hex } = await hashing();

    const hashed = hashIp("203.0.113.7");
    expect(hashed).toHaveLength(64);
    // An unsalted sha256 of an IPv4 address is reversible by brute force, so
    // the salt has to be in there.
    expect(hashed).not.toBe(sha256Hex("203.0.113.7"));
    expect(hashIp("203.0.113.7")).toBe(hashed);
    expect(hashIp("203.0.113.8")).not.toBe(hashed);
  });

  it("makes URL-safe tokens with no padding", async () => {
    const { randomToken } = await hashing();

    const token = randomToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token).not.toBe(randomToken());
  });

  it("makes recovery codes without the characters people mistype", async () => {
    const { randomRecoveryCode } = await hashing();

    const code = randomRecoveryCode();
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
    // I, O, 0 and 1 are the pairs that get confused off a printout.
    expect(code).not.toMatch(/[IO01]/);
  });

  it("compares digests without throwing on a length mismatch", async () => {
    const { timingSafeEqualHex, sha256Hex } = await hashing();

    const digest = sha256Hex("token");
    expect(timingSafeEqualHex(digest, digest)).toBe(true);
    expect(timingSafeEqualHex(digest, sha256Hex("other"))).toBe(false);
    // Node's timingSafeEqual throws on different lengths; that must not escape.
    expect(timingSafeEqualHex(digest, "abc")).toBe(false);
  });
});

describe("hashPassword / verifyPassword", () => {
  it("round-trips and rejects the wrong password", async () => {
    const { hashPassword, verifyPassword } = await password();

    const stored = await hashPassword("correct horse battery staple");
    expect(stored.startsWith("scrypt$32768$8$3$")).toBe(true);
    expect(await verifyPassword("correct horse battery staple", stored)).toBe(true);
    expect(await verifyPassword("Correct horse battery staple", stored)).toBe(false);
  }, 20_000);

  it("rejects a hash whose salt was edited", async () => {
    const { hashPassword, verifyPassword } = await password();

    const parts = (await hashPassword("correct horse battery staple")).split("$");
    parts[4] = Buffer.alloc(16, 9).toString("base64");
    expect(await verifyPassword("correct horse battery staple", parts.join("$"))).toBe(false);
  }, 20_000);

  it("rejects a malformed hash rather than throwing", async () => {
    const { verifyPassword } = await password();

    expect(await verifyPassword("anything", "")).toBe(false);
    expect(await verifyPassword("anything", "bcrypt$2b$10$abc")).toBe(false);
    expect(await verifyPassword("anything", "scrypt$x$8$3$c2FsdA==$aGFzaA==")).toBe(false);
  });

  it("refuses a hash that asks for more memory than this build allows", async () => {
    const { verifyPassword } = await password();

    // A row an attacker could write would otherwise turn one login attempt
    // into an enormous allocation.
    expect(await verifyPassword("anything", "scrypt$1048576$8$3$c2FsdA==$aGFzaA==")).toBe(false);
  });

  it("knows when a hash was made with different parameters", async () => {
    const { hashPassword, needsRehash } = await password();

    expect(needsRehash(await hashPassword("correct horse battery staple"))).toBe(false);
    expect(needsRehash("scrypt$16384$8$1$c2FsdA==$aGFzaA==")).toBe(true);
    expect(needsRehash("not a hash")).toBe(true);
  }, 20_000);

  it("spends the same work on an unknown email", async () => {
    const { verifyAgainstDummy } = await password();

    // Not a timing assertion -- those are measured in the e2e suite against a
    // real server. This only pins that the call exists and does the work,
    // because the login action's constant time depends on it.
    await expect(verifyAgainstDummy("whatever was typed")).resolves.toBeUndefined();
  }, 20_000);
});

describe("passwordProblem", () => {
  it("accepts a reasonable passphrase", async () => {
    const { passwordProblem } = await password();

    expect(passwordProblem("dhaka manifest tuesday", "admin@mehmanglobal.com")).toBeNull();
  });

  it.each([
    ["too short", "short1234", undefined],
    ["a single repeated character", "aaaaaaaaaaaaaa", undefined],
    ["a run of the alphabet", "abcdefghijklmn", undefined],
    ["a run of a keyboard row", "qwertyuiopasdf", undefined],
    ["on the common list", "motherfucker", undefined],
    ["the email local part", "admin-mehman-2026", "admin@mehmanglobal.com"],
  ])("refuses %s", async (_label, value, email) => {
    const { passwordProblem } = await password();

    expect(passwordProblem(value, email)).toBeTypeOf("string");
  });

  it("refuses more than the maximum", async () => {
    const { passwordProblem, PASSWORD_MAX } = await password();

    expect(passwordProblem("a".repeat(PASSWORD_MAX + 1))).toBeTypeOf("string");
  });

  it("does not trip on a short local part that happens to appear", async () => {
    const { passwordProblem } = await password();

    // A two-character local part would match almost any passphrase, so the
    // rule only applies from three characters up.
    expect(passwordProblem("dhaka manifest tuesday", "jo@mehmanglobal.com")).toBeNull();
  });
});
