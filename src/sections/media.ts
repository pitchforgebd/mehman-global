import { z } from "zod";

/**
 * An image slot — docs/11 section 5.
 *
 * `brief` is what the client is being asked for, shown in the frame until a
 * photograph arrives, so the set of empty slots doubles as the shot list.
 * `alt` matters the moment `src` exists: a content image without it fails the
 * QA checklist (docs/15 section 6).
 */
export const mediaSchema = z.object({
  brief: z.string().min(1).max(120),
  ratio: z.enum(["16/9", "4/3", "3/4", "1/1", "21/9"]).default("4/3"),
  src: z.string().optional(),
  alt: z.string().max(200).optional(),
  /** A strip across the foot of the photograph, e.g. a test reference. */
  caption: z.string().max(80).optional(),
});

export type MediaData = z.infer<typeof mediaSchema>;
