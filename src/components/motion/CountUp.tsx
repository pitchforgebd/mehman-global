"use client";

import { useEffect, useRef, useState } from "react";

/**
 * docs/09 section 3 and docs/08 section A1 — the number is rendered in the HTML
 * by the server and this only animates it visually. Crawlers, reader modes and
 * users without JS all see the real figure, which is the specific defect the
 * reference site had (docs/00 section 6: counters rendering "0+").
 *
 * Under reduced motion the final value is shown immediately.
 */
export function CountUp({
  value,
  durationMs = 1200,
  children,
}: {
  value: number;
  durationMs?: number;
  /** The server-rendered figure. Shown as-is until the animation starts. */
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  // Count with thousands commas only if the figure itself is written with them.
  const grouped = typeof children === "string" ? children.includes(",") : true;
  const [display, setDisplay] = useState<number | null>(null);
  // "6 corridors" or "RL-2337" is words with a figure in it: counting would
  // drop the words for a second and shift everything beside it.
  const countable = typeof children !== "string" || /^[\d.,\s+%]+$/.test(children);

  useEffect(() => {
    const node = ref.current;
    if (!node || !countable) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();

        const start = performance.now();
        let frame = 0;

        const tick = (now: number) => {
          const progress = Math.min((now - start) / durationMs, 1);
          // easeOutCubic — settles rather than stopping dead
          const eased = 1 - Math.pow(1 - progress, 3);
          // It ends on the editor's own text ("Shown as"), not on a number
          // formatted here: "2026" became "2,026" and "18+" lost its plus
          // once the count finished (D-162).
          if (progress < 1) {
            setDisplay(Math.round(value * eased));
            frame = requestAnimationFrame(tick);
          } else setDisplay(null);
        };

        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
      },
      { threshold: 0.4 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [value, durationMs, countable]);

  return (
    <span ref={ref} className="tabular">
      {display === null ? children : grouped ? display.toLocaleString("en-US") : String(display)}
    </span>
  );
}
