/**
 * URL sanitising — docs/07 section 9.
 *
 * One place decides what counts as a safe destination, because every other
 * answer to that question is a vector: a `javascript:` href in a rich-text
 * link, a `data:` URL in an editor-supplied CTA, a protocol-relative `//evil`
 * that looks local but is not.
 *
 * Allowed: `http:`, `https:`, `mailto:`, `tel:`, and site-relative paths that
 * begin with a single `/`. Everything else returns null, and the caller decides
 * whether that means "drop the link" or "fail the build".
 */
const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

export function sanitizeUrl(value: string): string | null {
  const url = value.trim();
  if (url === "") return null;

  // A bare fragment is a legitimate in-page link; "#" alone is not a
  // destination at all, which is the defect docs/00 section 6 records.
  if (url.startsWith("#")) return url.length > 1 ? url : null;

  if (url.startsWith("/")) {
    // "//host" is protocol-relative and leaves the site despite looking local.
    return url.startsWith("//") ? null : url;
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    // Not absolute and not rooted: a relative path like "about" is ambiguous
    // once a page moves, so it is rejected rather than guessed at.
    return null;
  }

  return ALLOWED_PROTOCOLS.has(parsed.protocol) ? url : null;
}

/** A phone number as it is written for people, as a link that dials it. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+\d]/g, "")}`;
}

/** True when a destination leaves this site and so needs `rel` and a new tab. */
export function isExternal(href: string): boolean {
  return /^(https?:)?\/\//i.test(href);
}

/**
 * A redirect target supplied in a query string, e.g. `?next=`.
 *
 * Stricter than `sanitizeUrl`: only site-relative paths, never a protocol, so
 * a login redirect cannot be pointed at another host (docs/07 section 9).
 *
 * **The check is the URL parser's, not a list of forbidden spellings.** The
 * first version of this asked whether the string began with one slash and not
 * two, and three different inputs got past it, each of them a working open
 * redirect on the login page:
 *
 * - `/\evil.example` — the URL standard reads a backslash as a separator for
 *   http(s), so this is `//evil.example` by the time a browser navigates.
 * - `/\/evil.example` — the same, one character further on.
 * - `/..//evil.example` — a single slash until path normalisation collapses the
 *   `..` and leaves `//evil.example`.
 *
 * So the path is resolved against an origin that cannot exist and the answer is
 * accepted only if it is still on that origin. The parser normalises as a
 * browser would, which is the behaviour being defended against, and what comes
 * back is the normalised path rather than the caller's spelling of it.
 */
const PROBE_ORIGIN = "https://probe.invalid";

/**
 * True for a C0 control character or DEL.
 *
 * Char codes rather than a character class, because writing the range as a
 * regular expression literal puts a real NUL byte in this file, and a source
 * file with a NUL in it stops being text to most of the tools that read it.
 */
function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  const raw = value.trim();
  if (!raw.startsWith("/")) return null;

  // Control characters and backslashes are stripped or re-read by browsers
  // before the URL is parsed, and `://` has no place in a site-relative path.
  if (raw.includes("\\") || raw.includes("://")) return null;
  if (hasControlCharacter(raw)) return null;

  let parsed: URL;
  try {
    parsed = new URL(raw, PROBE_ORIGIN);
  } catch {
    return null;
  }
  if (parsed.origin !== PROBE_ORIGIN) return null;

  const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  // After normalisation, because `/..//x` only becomes protocol-relative here.
  return path.startsWith("//") ? null : path;
}
