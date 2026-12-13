import { z } from "zod";

import { linkValueSchema } from "@/sections/link";
import { sourceSchema } from "@/sections/source";

/**
 * Partner, parent and sister-concern marks — docs/03 section 3.1 items 14-16.
 *
 * Three variants because the three uses differ: a long partner list scrolls,
 * a small set sits in a grid, and a single parent mark stands alone.
 */
export const logoSchema = z.object({
  name: z.string().min(1).max(60),
  src: z.string().optional(),
  link: linkValueSchema.optional(),
});

export const logoWallSchema = z.object({
  source: sourceSchema,
  /** Used when `source` is `manual`; ignored otherwise. */
  logos: z.array(logoSchema).max(40).default([]),
  note: z.string().max(160).optional(),
});

export type LogoWallData = z.infer<typeof logoWallSchema>;
