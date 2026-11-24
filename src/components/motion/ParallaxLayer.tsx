"use client";

import { useEffect, useRef, useState } from "react";
import { useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";

/**
 * A background photograph that drifts as the section passes — docs/09 section 8.
 *
 * Driven by Motion's scroll progress rather than a CSS scroll timeline, so it
 * works in Safari and Firefox as well as Chromium (D-047). `background-attachment:
 * fixed` is still avoided: it stutters badly on mobile.
 *
 * The layer is oversized by 12% so the drift never exposes an edge, and the
 * section clips it. Transform only — the image itself never moves in layout.
 */
export function ParallaxLayer({ image }: { image: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  return (
    <m.span
      ref={ref}
      aria-hidden="true"
      data-parallax-layer
      className="absolute inset-0 -z-20 bg-cover bg-center will-change-transform"
      style={{
        backgroundImage: `url(${image})`,
        scale: 1.12,
        ...(enabled ? { y } : {}),
      }}
    />
  );
}
