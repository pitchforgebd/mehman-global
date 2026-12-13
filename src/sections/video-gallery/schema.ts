import { z } from "zod";

import { sourceSchema } from "@/sections/source";

/**
 * Videos that cost nothing until played — docs/12 section 3.
 *
 * `available` is false only for a placeholder: the card looks exactly as it
 * will, but pressing play says so rather than playing someone else's clip in
 * front of them. A video added from the admin is available from the start.
 */
export const videoSchema = z.object({
  youtubeId: z.string().min(5).max(20),
  title: z.string().min(1).max(120),
  /** Optional: without one the card uses the video's own YouTube thumbnail. */
  poster: z.string().min(1).optional(),
  duration: z.string().max(8).optional(),
  /** Off only for a placeholder clip whose footage does not exist yet. */
  available: z.boolean().default(true),
});

export const videoGallerySchema = z.object({
  source: sourceSchema,
  /** Used when `source` is `manual`; ignored otherwise. */
  videos: z.array(videoSchema).max(12).default([]),
});

export type VideoGalleryData = z.infer<typeof videoGallerySchema>;
