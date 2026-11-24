import { z } from "zod";

import { linkValueSchema } from "@/sections/link";
import { mediaSchema } from "@/sections/media";

/**
 * The opening block of an interior page — docs/03 section 3.
 *
 * Variants: `default` (text only), `with-image`, `compact` (form pages, where
 * the form itself is the content and the hero should get out of the way).
 */
export const pageHeroSchema = z.object({
  eyebrow: z.string().max(60).optional(),
  title: z.string().min(1).max(120),
  intro: z.string().max(320).optional(),
  media: mediaSchema.optional(),
  ctas: z.array(linkValueSchema).max(2).default([]),
  badges: z
    .array(z.object({ label: z.string().max(24), value: z.string().max(32) }))
    .max(4)
    .default([]),
  /** Route codes, the signature detail — docs/09 section 1. */
  route: z.object({ from: z.string().length(3), to: z.string().length(3) }).optional(),
  showBreadcrumb: z.boolean().default(true),
});

export type PageHeroData = z.infer<typeof pageHeroSchema>;
