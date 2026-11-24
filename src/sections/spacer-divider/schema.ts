import { z } from "zod";

/**
 * Breathing room, or a rule — docs/04 section 3.
 *
 * It exists so an editor can separate two sections without reaching for an
 * empty rich-text block, which is what they would otherwise do.
 */
export const spacerDividerSchema = z.object({
  size: z.enum(["small", "medium", "large"]).default("medium"),
});

export type SpacerDividerData = z.infer<typeof spacerDividerSchema>;
