"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import * as m from "motion/react-m";

import { cx } from "@/lib/cx";

/**
 * A rule that draws itself when the figure above it comes into view.
 *
 * Decorative, so it is hidden from assistive technology. It follows the same
 * arming rule as `Reveal` (D-047): the server renders it complete, and it only
 * collapses to zero on the client, after mount, and only when it is still
 * below the fold.
 */
export function GrowRule({ className, delay = 0 }: { className?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [armed, setArmed] = useState(false);
  const inView = useInView(ref, { once: true, amount: 0.5 });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (node.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setArmed(true);
  }, []);

  const collapsed = armed && !inView;

  return (
    <span ref={ref} aria-hidden="true" className={cx("block h-0.5 w-full bg-paper/15", className)}>
      <m.span
        className="block h-full w-full origin-left bg-brand-bright"
        animate={{ scaleX: collapsed ? 0 : 1 }}
        transition={
          collapsed ? { duration: 0 } : { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }
        }
      />
    </span>
  );
}
