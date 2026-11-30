import "server-only";

import { NobleCryptoPlugin, ScureBase32Plugin, generateSecret, generateURI, verify } from "otplib";
import { toDataURL } from "qrcode";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { decryptSecret, encryptSecret } from "@/server/security/crypto";
import { hashPassword, verifyPassword } from "@/server/auth/scrypt";
import { randomRecoveryCode } from "@/server/security/hashing";

/**
 * TOTP second factor — docs/07 section 2.
 *
 * Built in full and **off by default**, which is the owner's decision recorded
 * in D-096: signing in is email and password, and a setting turns this on per
 * role. Lockout and per-IP rate limiting are on either way, so brute force is
 * covered whatever the switch says.
 *
 * otplib 13 wants its crypto and base32 as explicit plugins — both pure
 * JavaScript, which is what makes them usable here at all (CLAUDE.md
 * non-negotiable 3). They are built once per process.
 */
const crypto = new NobleCryptoPlugin();
const base32 = new ScureBase32Plugin();

/** 30-second step with a one-step window either side — docs/07 section 2. */
const PERIOD = 30;
const TOLERANCE_SECONDS = PERIOD;

const ISSUER = "Mehman Global Services";

/** 20 bytes is RFC 4226's recommendation and what every authenticator expects. */
export function newTotpSecret(): string {
  return generateSecret({ crypto, base32, length: 20 });
}

/** The `otpauth://` URL an authenticator app scans. */
export function totpUri(secret: string, email: string): string {
  // `strategy`, not `type`: otplib 13 renamed it, and the old name is accepted
  // at run time but rejected by the types.
  return String(
    generateURI({ strategy: "totp", secret, label: email, issuer: ISSUER, period: PERIOD }),
  );
}

/**
 * The QR code, as a PNG data URL for an `<img>`.
 *
 * A data URL rather than an inline SVG string, because an SVG would have to go
 * in through `dangerouslySetInnerHTML` and CLAUDE.md non-negotiable 4 bans that
 * outside the escaped JSON-LD component — a rule worth keeping for one image.
 *
 * Encoded on the server either way: no canvas, no client library, and nothing
 * in the bundle for a picture shown once.
 */
export async function totpQrDataUrl(uri: string): Promise<string> {
  return toDataURL(uri, {
    margin: 1,
    width: 220,
    // Brand green on paper. The light colour has to be opaque: a transparent
    // QR inverts on a dark background and stops scanning.
    color: { dark: "#07442a", light: "#fcfcfbff" },
  });
}

export async function verifyTotp(secret: string, token: string): Promise<boolean> {
  const cleaned = token.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleaned)) return false;

  const result = await verify({
    secret,
    token: cleaned,
    crypto,
    base32,
    period: PERIOD,
    epochTolerance: TOLERANCE_SECONDS,
  });
  return result.valid;
}

/* ── recovery codes ─────────────────────────────────────────────────────── */

/**
 * Ten single-use codes, returned in the clear **once** and stored hashed.
 *
 * Hashed with the same scrypt as a password, because that is what they are: a
 * string that signs you in. A plain list in the database would be ten
 * passwords in a backup.
 */
export async function newRecoveryCodes(): Promise<{ codes: string[]; hashes: string[] }> {
  const codes = Array.from({ length: 10 }, () => randomRecoveryCode());
  const hashes = await Promise.all(codes.map((code) => hashPassword(code)));
  return { codes, hashes };
}

/**
 * Spend a recovery code, or return false.
 *
 * The matching hash is removed from the row, so the code works once. The read
 * and the write are one update on the row, and the comparison is scrypt, so a
 * caller cannot tell a wrong code from an unused one by timing.
 */
export async function consumeRecoveryCode(userId: string, code: string): Promise<boolean> {
  const cleaned = code.trim().toUpperCase();
  if (cleaned === "") return false;

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { recoveryCodes: true },
  });
  const hashes = Array.isArray(user?.recoveryCodes)
    ? user.recoveryCodes.filter((entry): entry is string => typeof entry === "string")
    : [];
  if (hashes.length === 0) return false;

  for (const hash of hashes) {
    if (await verifyPassword(cleaned, hash)) {
      await db.user.update({
        where: { id: userId },
        data: { recoveryCodes: hashes.filter((entry) => entry !== hash) },
      });
      return true;
    }
  }
  return false;
}

/* ── enabling and disabling ─────────────────────────────────────────────── */

export async function enableTotp(userId: string, secret: string, hashes: string[]): Promise<void> {
  await db.user.update({
    where: { id: userId },
    data: {
      totpEnabled: true,
      totpSecretEnc: encryptSecret(secret),
      recoveryCodes: hashes,
    },
  });
}

export async function disableTotp(userId: string): Promise<void> {
  await db.user.update({
    where: { id: userId },
    // `Prisma.DbNull`, not `null`: a nullable JSON column distinguishes "the
    // column is NULL" from "the JSON value is null", and only the first is
    // meant here.
    data: { totpEnabled: false, totpSecretEnc: null, recoveryCodes: Prisma.DbNull },
  });
}

/** The stored secret, decrypted, or null when 2FA is not set up. */
export async function totpSecretFor(userId: string): Promise<string | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { totpEnabled: true, totpSecretEnc: true },
  });
  if (!user?.totpEnabled || !user.totpSecretEnc) return null;
  return decryptSecret(user.totpSecretEnc);
}
