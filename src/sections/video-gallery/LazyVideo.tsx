"use client";

import { useState } from "react";

import { Icon } from "@/icons/Icon";
import { MediaFrame } from "@/components/site/MediaFrame";

/**
 * YouTube that costs nothing until it is wanted — docs/12 section 3.
 *
 * A poster and a play button; the iframe is injected on click and only then,
 * from youtube-nocookie.com. An embedded YouTube player pulls several hundred
 * kilobytes and sets cookies, which is not acceptable on page load.
 */
export function LazyVideo({
  youtubeId,
  title,
  brief,
}: {
  youtubeId: string;
  title: string;
  brief: string;
}) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="aspect-video border border-rule">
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
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group/video relative block w-full text-left focus-visible:outline-brand"
    >
      <MediaFrame brief={brief} ratio="16/9" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-ink text-paper transition-colors duration-(--dur-fast) group-hover/video:bg-brand">
          <Icon name="play" size="lg" decorative />
        </span>
      </span>
      <span className="sr-only">Play video: {title}</span>
      <span aria-hidden="true" className="mt-3 block text-sm font-medium text-ink">
        {title}
      </span>
    </button>
  );
}
