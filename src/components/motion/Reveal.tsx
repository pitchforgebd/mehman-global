"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import * as m from "motion/react-m";

import { cx } from "@/lib/cx";

/**
 * Fade and rise on first entry — docs/09 section 8.
 *
 * Two earlier attempts at this left whole sections blank, so the mechanism is
 * built so that it cannot (D-047):
 *
 *  - The server renders nothing hidden. There is no `initial` prop, so the
 *    HTML carries no `opacity: 0` and the page is complete without JavaScript.
 *  - Hiding only ever happens on the client, after mount, and only for an
 *    element that is **below the fold at that moment**. Anything the visitor
 *    can already see is never touched, including the LCP element.
 *  - That first hide is instant rather than animated, so an element cannot be
 *    caught fading out.
 *  - Under reduced motion nothing is armed at all, which is also why full-page
 *    screenshots are captured that way.
 *
 * `useInView` rather than `whileInView` because the component needs to know
 * whether it ever armed, and that is a decision taken after the first paint.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
  distance = 16,
}: {
  children: React.ReactNode;
  className?: string | undefined;
  /** Seconds. Used to stagger siblings — docs/09 section 8 caps this at six. */
  delay?: number;
  as?: "div" | "li" | "section";
  distance?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [released, setReleased] = useState(false);
  const inView = useInView(ref, { once: true, amount: 0.15 });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;

    // Only arm what is still below the fold. 0.9 rather than 1 so an element
    // just clipped by the bottom edge is left alone too.
    if (node.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setArmed(true);

    // Printing does not scroll, so release everything first.
    const release = () => setReleased(true);
    window.addEventListener("beforeprint", release);
    return () => window.removeEventListener("beforeprint", release);
  }, []);

  const hidden = armed && !inView && !released;
  const Component = as === "li" ? m.li : as === "section" ? m.section : m.div;

  return (
    <Component
      ref={ref as React.Ref<HTMLDivElement & HTMLLIElement>}
      data-reveal
      animate={hidden ? { opacity: 0, y: distance } : { opacity: 1, y: 0 }}
      // The hide is instantaneous; only the reveal is animated.
      transition={hidden ? { duration: 0 } : { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cx(className)}
    >
      {children}
    </Component>
  );
}
