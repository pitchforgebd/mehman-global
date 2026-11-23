"use client";

import * as m from "motion/react-m";

import { MotionProvider } from "@/components/motion/MotionProvider";

import { cx } from "@/lib/cx";

/**
 * docs/09 section 8 — 40-60ms between items, at most six staggered; everything
 * after the sixth appears together so a long list never crawls in.
 */
const MAX_STAGGERED = 6;

export function Stagger({
  children,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string | undefined;
  as?: "div" | "ul";
}) {
  const Component = as === "ul" ? m.ul : m.div;

  return (
    <MotionProvider>
      <Component
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.05 } },
        }}
        className={cx(className)}
      >
        {children}
      </Component>
    </MotionProvider>
  );
}

export function StaggerItem({
  children,
  className,
  index = 0,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string | undefined;
  index?: number;
  as?: "div" | "li";
}) {
  const Component = as === "li" ? m.li : m.div;
  const delay = Math.min(index, MAX_STAGGERED) * 0.05;

  return (
    <Component
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={cx(className)}
    >
      {children}
    </Component>
  );
}
