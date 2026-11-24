import { z } from "zod";

import { mediaSchema } from "@/sections/media";

/**
 * Reasons as hairline rows rather than another card grid — docs/09 section 2
 * bans three identical card grids in a row, so this section changes kind.
 */
export const featureSchema = z.object({
  icon: z.string().max(40).optional(),
  title: z.string().min(1).max(60),
  text: z.string().max(220).optional(),
});

export const featureListSchema = z.object({
  items: z.array(featureSchema).min(2).max(8),
  /** Optional photograph beside the list, for the `with-image` variant. */
  media: mediaSchema.optional(),
});

export type FeatureListData = z.infer<typeof featureListSchema>;
