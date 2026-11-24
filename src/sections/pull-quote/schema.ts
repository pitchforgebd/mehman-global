import { z } from "zod";

/** A single line set large, to break a long page — docs/03 section 3.7. */
export const pullQuoteSchema = z.object({
  quote: z.string().min(1).max(280),
  attribution: z.string().max(80).optional(),
});

export type PullQuoteData = z.infer<typeof pullQuoteSchema>;
