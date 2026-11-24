/**
 * Stagger delay for a revealed item, in seconds.
 *
 * It lives here rather than beside `Reveal` because `Reveal` is a client
 * module: a plain function exported from one cannot be called during the
 * server render, which is exactly where these delays are computed.
 *
 * 40ms per item, capped at six — docs/09 section 8, so a long grid never
 * crawls in one tile at a time.
 */
export function revealDelay(index: number): number {
  return Math.min(index, 6) * 0.04;
}
