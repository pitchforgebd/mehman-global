/**
 * YouTube links, in one place so the page editor, the gallery admin and the
 * public player agree on what a valid video is.
 *
 * Pure string handling — no network call. Nothing here fetches a video; the
 * thumbnail URL it builds is on `i.ytimg.com`, which the CSP already allows
 * (`src/proxy.ts`), and playback is `youtube-nocookie.com` only after a click.
 */

const ID = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be",
  "www.youtu.be",
]);

/**
 * The 11-character id inside a pasted value, or null when there is not one.
 *
 * Accepts a bare id, `watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`, `/live/`
 * and `/v/`. Strict: a lookalike host (`youtube.com.evil.example`) or a path
 * that merely contains something id-shaped is rejected, because the result is
 * put into an iframe `src`.
 */
export function parseYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (ID.test(trimmed)) return trimmed;

  let url: URL;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;

  if (url.hostname.toLowerCase().endsWith("youtu.be")) {
    const first = url.pathname.split("/")[1] ?? "";
    return ID.test(first) ? first : null;
  }

  const v = url.searchParams.get("v");
  if (v && ID.test(v)) return v;

  const segment = /^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})(?:[/?]|$)/.exec(url.pathname);
  return segment?.[1] ?? null;
}

/**
 * For an input box that is still being typed in: the id when the value parses,
 * otherwise exactly what was typed, so half a URL is not thrown away.
 */
export function extractYouTubeId(input: string): string {
  return parseYouTubeId(input) ?? input.trim();
}

export function youtubeThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function youtubeEmbedUrl(id: string, options?: { autoplay?: boolean }): string {
  const query = options?.autoplay ? "?autoplay=1" : "";
  return `https://www.youtube-nocookie.com/embed/${id}${query}`;
}

export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}
