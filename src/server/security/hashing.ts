import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

import { env } from "@/env";

/**
 * One-way hashes and random tokens — docs/07 sections 3, 6 and 10.
 *
 * Separate from `crypto.ts` because nothing here is reversible, and that is the
 * point: a session token, a reset token and an IP address are all things the
 * database should not be able to give back.
 */

/** A session or reset token: 32 random bytes, URL-safe, no padding. */
export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

/** A recovery code people have to type: 10 characters in two groups. */
export function randomRecoveryCode(): string {
  // No I, O, 0, 1 — they are the pairs people mistype off a printout, and a
  // recovery code is read off a printout by definition.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(10);
  const chars = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]);
  return `${chars.slice(0, 5).join("")}-${chars.slice(5).join("")}`;
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * An IP address, hashed with a per-install salt — docs/07 section 10.
 *
 * Audit rows and rate-limit keys both need to tell one visitor from another
 * without being able to say who. The salt is what stops that: an unsalted
 * sha256 of an IPv4 address is reversible by brute force in seconds, because
 * there are only four billion of them.
 */
export function hashIp(ip: string): string {
  if (!env.IP_HASH_SALT) {
    throw new Error("IP_HASH_SALT is required before an IP address can be hashed or rate-limited.");
  }
  return sha256Hex(`${ip}${env.IP_HASH_SALT}`);
}

/**
 * Compare two hex digests without leaking where they first differ.
 *
 * `===` on a session-token hash is a timing oracle: the comparison stops at the
 * first wrong byte, so the time it takes says how much of a guess was right.
 */
export function timingSafeEqualHex(left: string, right: string): boolean {
  // `timingSafeEqual` throws on a length mismatch, which would itself leak, so
  // the lengths are checked first and a mismatch is simply false.
  if (left.length !== right.length) return false;
  return timingSafeEqual(Buffer.from(left, "hex"), Buffer.from(right, "hex"));
}
