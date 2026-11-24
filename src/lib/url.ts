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

/** True when a destination leaves this site and so needs `rel` and a new tab. */
export function isExternal(href: string): boolean {
  return /^(https?:)?\/\//i.test(href);
}

/**
 * A redirect target supplied in a query string, e.g. `?next=`.
 *
 * Stricter than `sanitizeUrl`: only site-relative paths, never a protocol, so
 * a login redirect cannot be pointed at another host (docs/07 section 9).
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  const path = value.trim();
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  return path;
}
