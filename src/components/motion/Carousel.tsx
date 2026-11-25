"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as m from "motion/react-m";

import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * One carousel, two tones — docs/09 section 5.
 *
 * Built for the hero, and now also carrying client feedback (D-053), which is
 * what `tone` is for: the controls need paper colours on the band and ink
 * colours on a light section. A second carousel implementation would mean a
 * second set of keyboard, pause and focus bugs.
 *
 * Five rules it enforces:
 *
 *  - Every slide is server-rendered and stays in the DOM, so the content is
 *    readable without JavaScript and by a crawler.
 *  - **Every slide occupies the same grid cell**, so the carousel is always as
 *    tall as its tallest slide and the page never moves when it rotates
 *    (D-069). The first version put the active slide in flow and stacked the
 *    rest on top of it absolutely, which meant a longer headline made the hero
 *    taller — the jump the owner reported.
 *  - The first slide never starts at opacity 0, because in the hero it holds
 *    the LCP element (docs/09 section 8).
 *  - Reduced motion disables autoplay entirely (docs/09 section 9).
 *  - A progress line and `01 / 03` index instead of dots, with a real pause
 *    control, because a carousel that cannot be paused fails WCAG 2.2.
 */
export function Carousel({
  slides,
  autoplaySeconds = 7,
  label = "Highlights",
  tone = "inverse",
  className,
}: {
  slides: React.ReactNode[];
  autoplaySeconds?: number;
  label?: string;
  tone?: "inverse" | "default";
  className?: string | undefined;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const go = useCallback(
    (delta: number) => setIndex((current) => (current + delta + slides.length) % slides.length),
    [slides.length],
  );

  useEffect(() => {
    if (reduced || paused || slides.length < 2) return;
    const timer = window.setInterval(() => go(1), autoplaySeconds * 1000);
    return () => window.clearInterval(timer);
  }, [reduced, paused, slides.length, autoplaySeconds, go]);

  if (slides.length === 0) return null;

  return (
    <div
      ref={regionRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cx("relative isolate", className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(1);
        if (event.key === "ArrowLeft") go(-1);
      }}
    >
      {/* One grid cell, every slide in it. The cell is as tall as the tallest
          slide, so rotating never changes the height of the page — and unlike
          an absolute stack, the slides still size the container. */}
      <div className="grid">
        {slides.map((slide, i) => (
          <m.div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            aria-hidden={i !== index}
            // Every slide shares cell 1/1. Only opacity animates, never layout.
            className={cx("col-start-1 row-start-1", i !== index && "pointer-events-none")}
            // `initial` is what puts opacity into the server-rendered HTML.
            // Without it every slide ships opaque and they stack on top of each
            // other until hydration finishes — which a screenshot taken before
            // then shows as three headlines printed over one another.
            initial={{ opacity: i === 0 ? 1 : 0 }}
            animate={{ opacity: i === index ? 1 : 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            {...(i !== index ? { inert: true } : {})}
          >
            {slide}
          </m.div>
        ))}
      </div>

      {slides.length > 1 ? (
        <div className={tone === "inverse" ? "absolute inset-x-0 bottom-0 z-10" : "relative mt-10"}>
          <div
            className={cx(
              "flex items-center gap-4",
              tone === "inverse" && "mx-auto max-w-(--container-site) px-4 pb-10 md:px-6 lg:pb-6",
            )}
          >
            <span
              className={cx("tabular text-label", tone === "inverse" ? "text-paper" : "text-ink-3")}
            >
              {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>

            <div
              data-carousel-track
              className={cx("relative h-px flex-1", tone === "inverse" ? "bg-paper/35" : "bg-rule")}
            >
              <m.span
                className={cx(
                  "absolute inset-y-0 left-0 block origin-left",
                  tone === "inverse" ? "bg-paper" : "bg-brand",
                )}
                animate={{ width: `${((index + 1) / slides.length) * 100}%` }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>

            <div className="flex items-center gap-1">
              <SliderButton
                onClick={() => go(-1)}
                icon="caretLeft"
                label="Previous slide"
                tone={tone}
              />
              {!reduced ? (
                <SliderButton
                  onClick={() => setPaused((p) => !p)}
                  icon={paused ? "play" : "minus"}
                  label={paused ? "Resume slideshow" : "Pause slideshow"}
                  tone={tone}
                />
              ) : null}
              <SliderButton
                onClick={() => go(1)}
                icon="caretRight"
                label="Next slide"
                tone={tone}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SliderButton({
  onClick,
  icon,
  label,
  tone,
}: {
  onClick: () => void;
  icon: "caretLeft" | "caretRight" | "play" | "minus";
  label: string;
  tone: "inverse" | "default";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "rounded-sm p-2 transition-colors duration-(--dur-fast)",
        tone === "inverse"
          ? "text-paper/80 hover:bg-paper/10 hover:text-paper"
          : "text-ink-3 hover:bg-paper-2 hover:text-ink",
      )}
    >
      <Icon name={icon} size="sm" label={label} />
    </button>
  );
}
