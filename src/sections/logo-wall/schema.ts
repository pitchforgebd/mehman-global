import { z } from "zod";

import { linkValueSchema } from "@/sections/link";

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
  logos: z.array(logoSchema).min(1).max(40),
  note: z.string().max(160).optional(),
});

export type LogoWallData = z.infer<typeof logoWallSchema>;
