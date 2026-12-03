import "server-only";

/**
 * What every email template builds its markup from — docs/10 section 4.
 *
 * No images, no tracking pixel, no layout table: the first two auth emails
 * (Phase 5) went to one or two staff accounts, where any decoration is a thing
 * that can make a mail filter take the message for spam. The lead templates
 * (Phase 8) keep the same minimum markup for the same reason — a lead's
 * auto-reply landing in spam is a prospect lost quietly.
 */

/** The minimum markup that renders the same in Outlook and in Gmail. */
export function wrap(lines: string[]): string {
  const paragraphs = lines
    .filter(Boolean)
    .map((line) => `<p style="margin:0 0 12px">${escapeHtml(line)}</p>`)
    .join("");

  return [
    '<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;',
    'font-size:15px;line-height:1.6;color:#1b1b1b;max-width:36em">',
    paragraphs,
    "</div>",
  ].join("");
}

/**
 * Escaped by hand, because this is the one place in the project that builds
 * markup from a string rather than rendering it through React — and a display
 * name or a lead's own message is attacker-controlled.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
