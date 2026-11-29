import { z } from "zod";

import { linkValueSchema } from "@/sections/link";
import { mediaSchema } from "@/sections/media";

/**
 * Text beside a photograph — docs/03 section 3.1.
 *
 * Variants set which side the image takes, so two splits in a row do not read
 * as the same block twice; `text-only` drops the image for a page that needs
 * the prose without a picture.
 */
export const richSplitSchema = z.object({
  media: mediaSchema,
  /**
   * Extra photographs, laid over the corners of the main one (D-086). Two at
   * most: a collage is a composition, and a third frame turns it into a grid.
   * Omitted everywhere it would just be more pictures of the same thing.
   */
  collage: z.array(mediaSchema).max(2).default([]),
  body: z.array(z.string().min(1).max(600)).min(1).max(4),
  bullets: z.array(z.string().min(1).max(120)).max(6).default([]),
  badges: z
    .array(z.object({ label: z.string().max(24), value: z.string().max(32) }))
    .max(3)
    .default([]),
  cta: linkValueSchema.optional(),
});

export type RichSplitData = z.infer<typeof richSplitSchema>;
