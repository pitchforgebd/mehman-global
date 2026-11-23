"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";

/**
 * docs/09 section 8 / docs/12 section 3.
 *
 * LazyMotion + domAnimation loads only the DOM animation feature set, which is
 * what keeps `m.*` small enough for the public bundle. `reducedMotion="user"`
 * means every animation below respects the OS setting without each component
 * having to check.
 *
 * Note the import split: LazyMotion, MotionConfig and domAnimation come from
 * `motion/react`, but the `m` components come from `motion/react-m` (D-023).
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}
