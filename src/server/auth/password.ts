import "server-only";

/**
 * Passwords — docs/07 section 2.
 *
 * This is the module application code imports. It carries the `server-only`
 * guard and holds nothing of its own: the hashing is in
 * `@/server/auth/scrypt`, which omits the guard so `prisma/seed.ts` can reach
 * it from a plain Node script, and the policy is in
 * `@/lib/password-policy`, which omits it so the field's help text can quote
 * the minimum from a client component.
 *
 * Two files with a reason each, and one import for everything else.
 */
export {
  hashPassword,
  needsRehash,
  verifyAgainstDummy,
  verifyPassword,
} from "@/server/auth/scrypt";

export { PASSWORD_MAX, PASSWORD_MIN, passwordProblem } from "@/lib/password-policy";
