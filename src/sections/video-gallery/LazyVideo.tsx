"use client";

import { useState } from "react";

import { Icon } from "@/icons/Icon";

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
}: {
  youtubeId: string;
  title: string;
  poster: string;
  duration?: string | undefined;
  available: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const [notified, setNotified] = useState(false);

  if (playing && available) {
    return (
      <div className="aspect-video overflow-hidden rounded-lg border border-rule">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => (available ? setPlaying(true) : setNotified(true))}
        className="group/video relative block w-full overflow-hidden rounded-lg border border-rule text-left shadow-(--shadow-card) transition-[transform,box-shadow] duration-(--dur-fast) hover:-translate-y-0.5 hover:shadow-(--shadow-card-hover) focus-visible:outline-brand"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- plain file
            until the media library lands in Phase 4. */}
        <img
          src={poster}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="aspect-video w-full object-cover"
        />

        <span className="absolute inset-0 flex items-center justify-center bg-ink/25 transition-colors duration-(--dur-fast) group-hover/video:bg-ink/35">
          <span className="flex size-14 items-center justify-center rounded-full bg-paper text-ink transition-colors duration-(--dur-fast) group-hover/video:bg-brand group-hover/video:text-brand-ink">
            <Icon name="play" size="lg" decorative />
          </span>
        </span>

        {duration ? (
          <span className="absolute right-3 bottom-3 rounded-xs bg-ink/80 px-2 py-1 text-code text-paper">
            {duration}
          </span>
        ) : null}

        <span className="sr-only">
          {available ? `Play video: ${title}` : `${title} — video not available yet`}
        </span>
      </button>

      <p aria-hidden="true" className="mt-3 text-sm font-medium text-ink">
        {title}
      </p>

      {/* Announced politely rather than as an alert: nothing has gone wrong. */}
      <p aria-live="polite" className="mt-1 min-h-5 text-sm text-ink-3">
        {notified ? "Video coming soon — the client's footage is not in yet" : ""}
      </p>
    </div>
  );
}
