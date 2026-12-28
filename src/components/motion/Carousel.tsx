"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as m from "motion/react-m";

import { Container } from "@/components/ui/Container";
import { SliderButton } from "@/components/motion/slider-controls";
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
  className,
}: {
  slides: React.ReactNode[];
  autoplaySeconds?: number;
  label?: string;
  className?: string | undefined;
}) {
  const [index, setIndex] = useState(0);
  // Two reasons to stand still, kept apart: a pointer or focus on the slider
  // holds it for a moment, and the button stops it until it is pressed again.
  const [held, setHeld] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [reduced, setReduced] = useState(true);
  const regionRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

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
    if (reduced || held || stopped || slides.length < 2) return;
    const timer = window.setInterval(() => go(1), autoplaySeconds * 1000);
    return () => window.clearInterval(timer);
  }, [reduced, held, stopped, slides.length, autoplaySeconds, go]);

  if (slides.length === 0) return null;

  return (
    <div
      ref={regionRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={cx("relative isolate", className)}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={() => setHeld(false)}
      // Swipe, on a touch screen only: a mouse drag here is a text selection.
      onTouchStart={(event) => {
        touchX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const end = event.changedTouches[0]?.clientX;
        if (touchX.current === null || end === undefined) return;
        const moved = end - touchX.current;
        touchX.current = null;
        if (Math.abs(moved) > 48) go(moved < 0 ? 1 : -1);
      }}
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
            //
            // `grid` on the wrapper, not just on the track: the grid stretches
            // this wrapper to the tallest slide, but its child kept its own
            // height, so a shorter slide's content sat at the top of the cell
            // with a band of empty space under it. One more grid makes the
            // child fill the wrapper, which is what lets the slide align its
            // own copy to the foot (D-088).
            className={cx("col-start-1 row-start-1 grid", i !== index && "pointer-events-none")}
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
        <div className="absolute inset-x-0 bottom-[2.125rem] z-10">
          <Container className="flex items-center gap-2.5 font-semibold text-paper">
            <SliderButton
              onClick={() => go(-1)}
              icon="caretLeft"
              label="Previous slide"
              tone="inverse"
            />
            <span className="tabular min-w-[3.25rem] text-center">
              {index + 1} / {slides.length}
            </span>
            <SliderButton
              onClick={() => go(1)}
              icon="caretRight"
              label="Next slide"
              tone="inverse"
            />
            {reduced ? null : (
              <SliderButton
                onClick={() => setStopped((value) => !value)}
                icon={stopped ? "play" : "minus"}
                label={stopped ? "Resume slideshow" : "Pause slideshow"}
                tone="inverse"
              />
            )}
          </Container>
        </div>
      ) : null}
    </div>
  );
}
