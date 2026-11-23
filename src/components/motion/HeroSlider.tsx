"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * Hero slider shell — docs/09 section 5.
 *
 * Phase 1 builds the mechanics; Phase 2 fills it from the `hero-slider` section
 * schema. Three rules this enforces for us:
 *
 *  - The first slide is always in the DOM and never starts at opacity 0, so the
 *    LCP element is paintable immediately (docs/09 section 8).
 *  - Reduced motion disables autoplay entirely (docs/09 section 9).
 *  - A progress line and `01 / 03` index instead of dots, with a real pause
 *    control, because a carousel that cannot be paused fails WCAG 2.2.
 */
export function HeroSlider({
  slides,
  autoplaySeconds = 7,
  className,
}: {
  slides: React.ReactNode[];
  autoplaySeconds?: number;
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
      aria-label="Highlights"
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
      {slides.map((slide, i) => (
        <div
          key={i}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${slides.length}`}
          aria-hidden={i !== index}
          // The active slide is laid out normally; the rest stack on top of it
          // absolutely. Only opacity animates, never layout.
          className={cx(
            i === index ? "relative" : "pointer-events-none absolute inset-0",
            "transition-opacity duration-(--dur-slow) ease-(--ease-out-soft)",
            i === index ? "opacity-100" : "opacity-0",
          )}
          {...(i !== index ? { inert: true } : {})}
        >
          {slide}
        </div>
      ))}

      {slides.length > 1 ? (
        <div className="absolute inset-x-0 bottom-0 z-10">
          <div className="mx-auto flex max-w-(--container-site) items-center gap-4 px-4 pb-6 md:px-6">
            <span className="tabular text-label text-paper/70">
              {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
            </span>

            <div className="relative h-px flex-1 bg-paper/25">
              <span
                className="absolute inset-y-0 left-0 block bg-paper transition-[width] duration-(--dur-base)"
                style={{ width: `${((index + 1) / slides.length) * 100}%` }}
              />
            </div>

            <div className="flex items-center gap-1">
              <SliderButton onClick={() => go(-1)} icon="caretLeft" label="Previous slide" />
              {!reduced ? (
                <SliderButton
                  onClick={() => setPaused((p) => !p)}
                  icon={paused ? "play" : "minus"}
                  label={paused ? "Resume slideshow" : "Pause slideshow"}
                />
              ) : null}
              <SliderButton onClick={() => go(1)} icon="caretRight" label="Next slide" />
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
}: {
  onClick: () => void;
  icon: "caretLeft" | "caretRight" | "play" | "minus";
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-sm p-2 text-paper/70 transition-colors duration-(--dur-fast) hover:bg-paper/10 hover:text-paper"
    >
      <Icon name={icon} size="sm" label={label} />
    </button>
  );
}
