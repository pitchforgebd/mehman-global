/**
 * The password policy — docs/07 section 2.
 *
 * In `src/lib` and not in `src/server`, because the help text under the field
 * quotes the minimum and that field is a client component. A second copy of the
 * number in the UI is a second place for it to drift. The check itself is pure,
 * so a later phase can also run it as the user types without the rules living
 * twice.
 *
 * It is not *only* run in the browser. Every path that sets a password calls
 * this on the server as well; what the browser does is save a round trip.
 */
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

/**
 * The common-password list, and why it is ten entries rather than ten thousand.
 *
 * docs/07 section 2 asks for the top-10k list and a twelve-character minimum.
 * Both were implemented, and then the list was measured against the minimum:
 * of the 10,001 entries in SecLists' `10k-most-common.txt`, **ten** are twelve
 * characters or longer. Every other entry is already refused for being too
 * short, so bundling 73 KB of data buys ten strings.
 *
 * Those ten are here instead. If the minimum is ever lowered, the full list has
 * to come back — the check, not the data, is what this records.
 */
const COMMON_LONG_PASSWORDS = new Set([
  "masterbating",
  "unbelievable",
  "businessbabe",
  "contortionist",
  "masterbaiting",
  "masturbation",
  "pornographic",
  "scandinavian",
  "films+pic+galeries",
  "motherfucker",
]);

/** A run of one character, or a straight run up or down the same sequence. */
function isRepetitiveOrSequential(password: string): boolean {
  const lower = password.toLowerCase();
  if (new Set(lower).size === 1) return true;

  const SEQUENCES = ["abcdefghijklmnopqrstuvwxyz", "0123456789", "qwertyuiopasdfghjklzxcvbnm"];
  for (const sequence of SEQUENCES) {
    const reversed = [...sequence].reverse().join("");
    if (sequence.includes(lower) || reversed.includes(lower)) return true;
  }
  return false;
}

/**
 * Returns the reason a password is unacceptable, or null when it is fine.
 *
 * No composition rules — no "one capital, one symbol" — which is NIST 800-63B's
 * position and docs/07's: they push people towards `Password1!` and towards
 * writing it down. Length, a blocklist and "not derived from your own email"
 * are what is left, and they are the three that matter.
 */
export function passwordProblem(password: string, email?: string): string | null {
  if (password.length < PASSWORD_MIN) {
    return `Use at least ${PASSWORD_MIN} characters. A few unrelated words is the easiest way to get there.`;
  }
  if (password.length > PASSWORD_MAX) {
    return `Use at most ${PASSWORD_MAX} characters.`;
  }

  const lower = password.toLowerCase();
  if (COMMON_LONG_PASSWORDS.has(lower)) {
    return "This password appears in published lists of common passwords. Choose another.";
  }
  if (isRepetitiveOrSequential(password)) {
    return "This is a single repeated character or a straight run of keys. Choose something less guessable.";
  }

  // Named, not hinted at. "Do not use your email address inside your password"
  // is baffling when the password is `Administration2026` and the address is
  // `admin@…` — the offending word is "admin", and nothing said so. docs/15
  // section 4 asks for messages that are specific enough to act on.
  const localPart = email?.split("@")[0]?.toLowerCase();
  if (localPart && localPart.length >= 3 && lower.includes(localPart)) {
    return `Your password cannot contain "${localPart}", which is the first part of your email address.`;
  }

  return null;
}
