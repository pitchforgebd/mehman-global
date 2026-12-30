"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { SliderRail, type SliderTone } from "@/components/motion/slider-controls";

/**
 * Three cards, sliding — the owner's request for the testimonials (D-073).
 *
 * Built on **native horizontal scrolling with scroll snapping**, not on a
 * transformed track. That decision does most of the work for free:
 *
 *  - it works with no JavaScript at all, so every card is readable and
 *    reachable in the server HTML;
 *  - a touch screen gets real momentum scrolling and a trackpad gets its
 *    two-finger swipe, neither of which a transform can imitate;
 *  - the browser keeps a focused card in view by itself, so keyboard users
 *    cannot land on something scrolled off screen.
 *
 * What is left for script is the part that is genuinely an enhancement: the
 * arrows, the progress line and the optional autoplay. Three cards at `lg`, two
 * at `sm`, one below — a quote cut in half is not a quote.
 */
/** One card plus its gap — measured, because the card width is a media query. */
function measureStep(track: HTMLElement): number {
  const first = track.firstElementChild as HTMLElement | null;
  if (!first) return track.clientWidth;
  const second = first.nextElementSibling as HTMLElement | null;
  return second ? second.offsetLeft - first.offsetLeft : first.offsetWidth;
}

export function TrackCarousel({
  items,
  label,
  tone = "default",
  autoplaySeconds = 0,
  perView = 3,
  className,
}: {
  items: React.ReactNode[];
  label: string;
  tone?: SliderTone;
  /** Cards visible at `lg`. Below that it steps down the same way either way. */
  perView?: 2 | 3 | 4;
  /** 0 disables autoplay entirely. Reduced motion disables it regardless. */
  autoplaySeconds?: number;
  className?: string | undefined;
}) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [reduced, setReduced] = useState(true);
  const [paused, setPaused] = useState(false);
  const [metrics, setMetrics] = useState({ left: 0, width: 1, view: 1, step: 1 });

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Scroll position drives the index and the progress line, so they stay true
  // when the visitor swipes rather than using the buttons. The step is
  // measured here too: the card width is a media query, and reading the DOM
  // while rendering is both a lint error and a way to miss a resize.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const read = () =>
      setMetrics({
        left: track.scrollLeft,
        width: track.scrollWidth,
        view: track.clientWidth,
        step: Math.max(1, measureStep(track)),
      });
    read();

    track.addEventListener("scroll", read, { passive: true });
    const observer = new ResizeObserver(read);
    observer.observe(track);
    return () => {
      track.removeEventListener("scroll", read);
      observer.disconnect();
    };
  }, []);

  /**
   * `wrap` is for autoplay only. A visitor who presses "next" at the end
   * expects nothing to happen, not to be thrown back to the first card — the
   * arrows say where they go and silently looping makes them lie.
   */
  const go = useCallback(
    (delta: number, wrap = false) => {
      const track = trackRef.current;
      if (!track) return;
      const behavior: ScrollBehavior = reduced ? "auto" : "smooth";
      const max = track.scrollWidth - track.clientWidth;
      const next = track.scrollLeft + delta * measureStep(track);
      const target = wrap && next > max - 1 ? 0 : Math.max(0, Math.min(max, next));
      track.scrollTo({ left: target, behavior });
    },
    [reduced],
  );

  useEffect(() => {
    if (reduced || paused || autoplaySeconds <= 0 || items.length < 2) return;
    const timer = window.setInterval(() => go(1, true), autoplaySeconds * 1000);
    return () => window.clearInterval(timer);
  }, [reduced, paused, autoplaySeconds, items.length, go]);

  const max = Math.max(1, metrics.width - metrics.view);
  const atStart = metrics.left <= 1;
  const atEnd = metrics.left >= max - 1;
  const position = Math.min(items.length, Math.round(metrics.left / metrics.step) + 1);
  const progress =
    metrics.width <= metrics.view ? 1 : (metrics.left + metrics.view) / metrics.width;

  return (
    <div
      className={className}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <ul
        ref={trackRef}
        tabIndex={0}
        aria-label={label}
        // `-mx-4 px-4` lets a card's focus ring and border breathe at the edges
        // without the track clipping them; `scroll-px-4` snaps the first card to
        // the heading's edge rather than to the track's.
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-5 overflow-x-auto px-4 pb-2 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, i) => (
          <li key={i} className={WIDTHS[perView]}>
            {item}
          </li>
        ))}
      </ul>

      {items.length > 1 ? (
        <SliderRail
          position={position}
          count={items.length}
          progress={progress}
          tone={tone}
          onPrev={() => go(-1)}
          onNext={() => go(1)}
          prevLabel="Previous"
          nextLabel="Next"
          atStart={atStart}
          atEnd={atEnd}
          {...(autoplaySeconds > 0 && !reduced
            ? { pause: { paused, toggle: () => setPaused((p) => !p) } }
            : {})}
          className="mt-8"
        />
      ) : null}
    </div>
  );
}

/**
 * Card widths per `perView`. Four is for upright people cards (D-173): a phone
 * shows one and the edge of the next, so it reads as something to swipe.
 */
const WIDTHS = {
  2: "w-[min(88%,30rem)] shrink-0 snap-start lg:w-[calc((100%-1.25rem)/2)]",
  3: "w-[min(85%,22rem)] shrink-0 snap-start sm:w-[calc(50%-0.625rem)] lg:w-[calc((100%-2.5rem)/3)]",
  4: "w-[min(70%,17rem)] shrink-0 snap-start sm:w-[calc(50%-0.625rem)] md:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-3.75rem)/4)]",
} as const;
