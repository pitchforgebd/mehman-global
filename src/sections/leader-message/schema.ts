import { z } from "zod";

import { mediaSchema } from "@/sections/media";

/** A signed message from the managing director — docs/03 section 3.2 item 8. */
export const leaderMessageSchema = z.object({
  media: mediaSchema,
  name: z.string().min(1).max(60),
  title: z.string().min(1).max(60),
  /** Tiptap JSON: this is prose, and it is long enough to need structure. */
  message: z.looseObject({ type: z.literal("doc") }),
  signoff: z.string().max(80).optional(),
});

export type LeaderMessageData = z.infer<typeof leaderMessageSchema>;
