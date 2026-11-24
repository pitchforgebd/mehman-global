import { z } from "zod";

/** The latest posts, optionally from one category — docs/04 section 3. */
export const blogFeedSchema = z.object({
  count: z.number().int().min(3).max(6).default(3),
  categoryId: z.string().min(1).optional(),
});

export type BlogFeedData = z.infer<typeof blogFeedSchema>;
