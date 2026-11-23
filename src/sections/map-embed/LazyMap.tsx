"use client";

import { useState } from "react";

import { Icon } from "@/icons/Icon";

/**
 * Google Maps on demand — docs/12 section 3.
 *
 * A static panel until the visitor asks for the map. Loading a Maps iframe on
 * every page view costs several hundred kilobytes and sets third-party cookies
 * for people who never look at it.
 */
export function LazyMap({
  query,
  address,
  height,
}: {
  query: string;
  address: string;
  height: number;
}) {
  const [loaded, setLoaded] = useState(false);
  const src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;

  if (loaded) {
    return (
      <iframe
        src={src}
        title={`Map showing ${address}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="w-full border border-rule"
        style={{ height }}
      />
    );
  }

  return (
    <div
      className="flex flex-col items-start justify-end gap-3 border border-rule bg-paper-2 p-6"
      style={{ height }}
    >
      <div className="flex items-start gap-2">
        <Icon name="location" size="md" decorative className="mt-0.5 text-ink-3" />
        <address className="text-sm leading-relaxed text-ink not-italic">{address}</address>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setLoaded(true)}
          className="inline-flex h-10 items-center rounded-sm bg-brand px-4 text-sm font-medium text-brand-ink transition-colors duration-(--dur-fast) hover:bg-success"
        >
          Load map
        </button>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center rounded-sm border border-ink/25 px-4 text-sm font-medium text-ink transition-colors duration-(--dur-fast) hover:border-brand hover:text-brand"
        >
          Open in Google Maps
        </a>
      </div>
      <p className="text-xs text-ink-3">
        The map loads only when you ask for it, so no third-party cookies are set otherwise
      </p>
    </div>
  );
}
