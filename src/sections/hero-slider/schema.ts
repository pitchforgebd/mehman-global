import { z } from "zod";

import { linkValueSchema } from "@/sections/link";

/**
 * One slide: a photograph, a claim, and up to two ways to act on it.
 *
 * The route codes and badges left the design in D-167. They stay readable so
 * that pages saved with them still parse.
 */
export const heroSlideSchema = z.object({
  routeFrom: z.string().length(3).optional(),
  routeTo: z.string().length(3).optional(),
  title: z.string().min(1).max(90),
  intro: z.string().min(1).max(260),
  /** Full-bleed photograph, changing with the slide. */
  image: z.string().min(1),
  ctas: z.array(linkValueSchema).min(1).max(2),
  badges: z
    .array(z.object({ label: z.string().max(24), value: z.string().max(24) }))
    .max(3)
    .default([]),
});

export const heroSliderSchema = z.object({
  slides: z.array(heroSlideSchema).min(1).max(5),
  autoplaySeconds: z.number().int().min(4).max(15).default(8),
});

export type HeroSliderData = z.infer<typeof heroSliderSchema>;
