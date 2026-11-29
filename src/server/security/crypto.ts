import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import { env } from "@/env";

/**
 * AES-256-GCM for secrets at rest — docs/07 section 9.
 *
 * What goes through here: the SMTP password, the Turnstile secret, and TOTP
 * secrets. All three are things an attacker who gets a database dump — a stolen
 * backup, a mis-scoped phpMyAdmin — would otherwise be able to use directly.
 * The key lives only in the environment, so a dump on its own is not enough.
 *
 * **The format carries its version**: `v1:<iv>:<tag>:<ciphertext>`, all base64.
 * Without the prefix there is no way to rotate the key or change the cipher
 * without a migration that has to guess what each row was encrypted with.
 *
 * GCM, not CBC: it authenticates as well as encrypts, so a row somebody edited
 * by hand fails to decrypt instead of decrypting to something else. The tag is
 * stored beside the ciphertext because Node returns it separately.
 */
const VERSION = "v1";

/** 96 bits is the GCM-recommended nonce length; longer ones are rehashed. */
const IV_BYTES = 12;

/**
 * The key is optional in `env` so the preview profile can run without secrets
 * (D-082). This is where it stops being optional: anything calling in is about
 * to handle a secret, and a missing key named here beats a cipher error.
 */
function key(): Buffer {
  if (!env.APP_ENCRYPTION_KEY) {
    throw new Error(
      "APP_ENCRYPTION_KEY is required to encrypt or decrypt a stored secret. " +
        "Generate one with: openssl rand -base64 32",
    );
  }
  return Buffer.from(env.APP_ENCRYPTION_KEY, "base64");
}

export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString("base64"),
    tag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(":");
}

export function decryptSecret(value: string): string {
  const parts = value.split(":");
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error(`Not an encrypted value this build understands: ${parts[0] ?? "(empty)"}`);
  }

  const [, ivB64, tagB64, ciphertextB64] = parts as [string, string, string, string];
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));

  // `final()` is what throws on a wrong key or a tampered value — the whole
  // reason this is GCM. The caller gets the error rather than a plausible
  // string made of nonsense.
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextB64, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

/**
 * Whether a stored value is already a ciphertext.
 *
 * The settings forms accept a new secret or leave the old one alone (docs/07
 * section 9), so a save has to tell "the user typed a new password" from "the
 * form sent back what it was given".
 */
export function isEncrypted(value: string): boolean {
  return value.startsWith(`${VERSION}:`) && value.split(":").length === 4;
}
