import { z } from "zod";

/**
 * Videos that cost nothing until played — docs/12 section 3.
 *
 * `available` is false until the client supplies footage: the card looks
 * exactly as it will, but pressing play says so rather than playing someone
 * else's clip in front of them.
 */
export const videoSchema = z.object({
  youtubeId: z.string().min(5).max(20),
  title: z.string().min(1).max(120),
  poster: z.string().min(1),
  duration: z.string().max(8).optional(),
  available: z.boolean().default(false),
});

export const videoGallerySchema = z.object({
  videos: z.array(videoSchema).min(1).max(6),
});

export type VideoGalleryData = z.infer<typeof videoGallerySchema>;
