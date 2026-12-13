"use client";

import { useEffect, useRef, useState } from "react";
import { useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";

import { mediaFileUrl } from "@/lib/media-url";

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
        // An uploaded photograph is a base path with no extension; a CSS
        // background cannot pick a width itself, so it gets the largest one.
        backgroundImage: `url(${mediaFileUrl(image, 1920)})`,
        scale: 1.12,
        ...(enabled ? { y } : {}),
      }}
    />
  );
}

/**
 * The same drift, but around a real `<img>` rather than a background — used by
 * the hero, where the photograph is the LCP element and has to keep its
 * `fetchPriority`, `loading` and `srcset` (D-070).
 *
 * The image is passed in as a child, so it is still rendered on the server by
 * the section that owns it; this component only applies a transform to the
 * frame around it. Transform only, oversized so the drift never exposes an
 * edge, and nothing moves under reduced motion.
 */
export function ParallaxFrame({
  children,
  className,
  /** Percent of the frame height to travel across the whole scroll range. */
  distance = 6,
}: {
  children: React.ReactNode;
  className?: string | undefined;
  distance?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${distance}%`, `${distance}%`]);

  return (
    <m.span
      ref={ref}
      aria-hidden="true"
      data-parallax-frame
      className={className}
      // Scaled by a little more than the travel, so neither edge can show.
      style={{ display: "block", scale: 1 + distance / 40, ...(enabled ? { y } : {}) }}
    >
      {children}
    </m.span>
  );
}
