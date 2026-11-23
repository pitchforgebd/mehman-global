"use client";

import * as m from "motion/react-m";

import { MotionProvider } from "@/components/motion/MotionProvider";

import { cx } from "@/lib/cx";

/**
 * Fade and rise on first entry — docs/09 section 8.
 *
 * Transform and opacity only, 12-24px, once. Anything above the fold must not
 * use this: the LCP element may never start at opacity 0 (docs/09 section 8).
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string | undefined;
  delay?: number;
  as?: "div" | "li" | "section";
}) {
  const Component = as === "li" ? m.li : as === "section" ? m.section : m.div;

  return (
    <MotionProvider>
      <Component
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.52, delay, ease: [0.22, 1, 0.36, 1] }}
        className={cx(className)}
      >
        {children}
      </Component>
    </MotionProvider>
  );
}
