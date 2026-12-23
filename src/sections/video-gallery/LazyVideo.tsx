"use client";

import { useState } from "react";

import { Icon } from "@/icons/Icon";
import { mediaImgProps } from "@/lib/media-url";
import { youtubeEmbedUrl, youtubeThumbnail } from "@/lib/youtube";

/**
 * A video card that costs nothing until it is wanted — docs/12 section 3.
 *
 * Poster and play button only; the iframe is injected on click, and only then,
 * from youtube-nocookie.com. An embedded player pulls several hundred
 * kilobytes and sets cookies on page load otherwise.
 *
 * Until the client supplies real clips, `available` is false: the card looks
 * exactly as it will, but pressing play says so rather than playing someone
 * else's video in front of them.
 */
export function LazyVideo({
  youtubeId,
  title,
  poster,
  duration,
  available,
  index,
}: {
  youtubeId: string;
  title: string;
  poster?: string | undefined;
  duration?: string | undefined;
  available: boolean;
  /** Numbered like the rest of the site's data (D-089). Omitted on a single. */
  index?: number;
}) {
  const [playing, setPlaying] = useState(false);
  const [notified, setNotified] = useState(false);

  if (playing && available) {
    return (
      <div className="aspect-video overflow-hidden rounded-lg border border-rule">
        <iframe
          src={youtubeEmbedUrl(youtubeId, { autoplay: true })}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <button
        type="button"
        onClick={() => (available ? setPlaying(true) : setNotified(true))}
        className="group/video relative block w-full overflow-hidden rounded-lg text-left focus-visible:outline-offset-4 focus-visible:outline-brand"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a YouTube thumbnail or a stored poster, neither goes through the image loader */}
        <img
          {...(poster ? mediaImgProps(poster) : { src: youtubeThumbnail(youtubeId) })}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="aspect-video w-full object-cover transition-transform duration-(--dur-slow) ease-(--ease-out-soft) group-hover/video:scale-[1.03]"
        />

        {/* A wash that is darkest at the foot, where the label sits, rather
            than a flat tint over the whole photograph (docs/09 section 7). */}
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-ink/5"
        />

        {/* Top-left, not centred: on a phone-width card a centred button sat
            on the two-line title pinned to the foot (D-162). */}
        <span className="absolute top-4 left-4">
          <span className="flex size-14 items-center justify-center rounded-full bg-brand text-brand-ink shadow-(--shadow-card-hover) transition-[background-color,transform] duration-(--dur-fast) group-hover/video:scale-105 group-hover/video:bg-brand-deep">
            <Icon name="play" size="lg" decorative />
          </span>
        </span>

        <span
          aria-hidden="true"
          className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4"
        >
          <span className="flex flex-col gap-1">
            {index === undefined ? null : (
              <span className="text-code text-paper/80">{String(index + 1).padStart(2, "0")}</span>
            )}
            <span className="text-h3 text-balance text-paper">{title}</span>
          </span>

          {duration ? (
            <span className="shrink-0 rounded-sm border border-paper/30 bg-ink/40 px-2 py-1 text-code text-paper">
              {duration}
            </span>
          ) : null}
        </span>

        <span className="sr-only">
          {available ? `Play video: ${title}` : `${title} — video not available yet`}
        </span>
      </button>

      {/* Announced politely rather than as an alert: nothing has gone wrong. */}
      <p aria-live="polite" className="mt-2 min-h-5 text-sm text-ink-3">
        {notified ? "Video coming soon — the client's footage is not in yet" : ""}
      </p>
    </div>
  );
}
