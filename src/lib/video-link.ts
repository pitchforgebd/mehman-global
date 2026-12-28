import { parseYouTubeId, youtubeEmbedUrl } from "@/lib/youtube";

/**
 * The two video sites a long description may embed (D-169). Only the site's
 * name and the video's id are stored, never the address that was pasted, so an
 * iframe can point nowhere else.
 */
export type VideoRef = { readonly provider: "youtube" | "vimeo"; readonly videoId: string };

const VIMEO_ID = /^\d{6,12}$/;
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com", "player.vimeo.com"]);

/** What a pasted link points at, or null when it is not one of the two. */
export function parseVideoLink(input: string): VideoRef | null {
  const trimmed = input.trim();
  if (!/[./]/.test(trimmed)) return null;
  const youtube = parseYouTubeId(trimmed);
  if (youtube) return { provider: "youtube", videoId: youtube };

  try {
    const url = new URL(/^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (!VIMEO_HOSTS.has(url.hostname.toLowerCase())) return null;
    const videoId = url.pathname.split("/").find((part) => VIMEO_ID.test(part));
    return videoId ? { provider: "vimeo", videoId } : null;
  } catch {
    return null;
  }
}

/** A stored reference, checked again before anything is drawn from it. */
export function readVideoRef(provider: unknown, videoId: unknown): VideoRef | null {
  if (typeof videoId !== "string") return null;
  if (provider === "youtube" && parseYouTubeId(videoId) === videoId) return { provider, videoId };
  if (provider === "vimeo" && VIMEO_ID.test(videoId)) return { provider, videoId };
  return null;
}

export function videoEmbedUrl({ provider, videoId }: VideoRef): string {
  return provider === "youtube"
    ? youtubeEmbedUrl(videoId)
    : `https://player.vimeo.com/video/${videoId}?dnt=1`;
}
