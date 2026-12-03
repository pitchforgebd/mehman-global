/**
 * Reading time, computed from a Tiptap document — docs/04 section 7.
 *
 * Never a field an editor fills in: the post service calls this on every
 * save, the same way `createPage`'s slug is suggested rather than typed.
 * 200 words a minute is the usual blog-post estimate; there is no figure for
 * it in docs, so this is the one picked rather than left unstated.
 */
const WORDS_PER_MINUTE = 200;

/** Every text node's own text, walked without assuming which nodes hold one. */
function wordsIn(node: unknown): number {
  if (!node || typeof node !== "object") return 0;
  const candidate = node as { type?: unknown; text?: unknown; content?: unknown };

  let words = 0;
  if (candidate.type === "text" && typeof candidate.text === "string") {
    words += candidate.text.trim().split(/\s+/).filter(Boolean).length;
  }
  if (Array.isArray(candidate.content)) {
    for (const child of candidate.content) words += wordsIn(child);
  }
  return words;
}

/** Minutes, rounded up, never less than one — a one-sentence post still takes a minute to open. */
export function readingMinutesOf(doc: unknown): number {
  return Math.max(1, Math.ceil(wordsIn(doc) / WORDS_PER_MINUTE));
}
