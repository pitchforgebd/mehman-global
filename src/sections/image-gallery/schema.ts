import { z } from "zod";

import { linkValueSchema } from "@/sections/link";
import { sourceSchema } from "@/sections/source";

/**
 * A set of photographs — docs/03 section 3.3.
 *
 * Alt text is required on every image, not optional: this section exists to
 * show pictures, and a gallery of unlabelled images is unusable with a screen
 * reader (docs/15 section 6).
 */
export const galleryImageSchema = z.object({
  src: z.string().min(1),
  alt: z.string().min(1).max(200),
  caption: z.string().max(160).optional(),
});

export const imageGallerySchema = z.object({
  source: sourceSchema,
  /** `dashboard` only: the ticked albums' slugs. Empty shows every album, each under its title. */
  albums: z.array(z.string().max(120)).max(20).default([]),
  /**
   * Before D-161: one album typed by hand (its slug, though editors typed the
   * title). Still read when `albums` is empty; the picker replaces it.
   */
  album: z.string().max(120).optional(),
  /** `dashboard` only: one mosaic of the photographs marked for the home page. */
  homeOnly: z.boolean().default(false),
  /** Used when `source` is `manual`; ignored otherwise. */
  images: z.array(galleryImageSchema).max(40).default([]),
  lightbox: z.boolean().default(true),
  /** Beside the heading, such as "View full gallery". */
  cta: linkValueSchema.optional(),
});

export type ImageGalleryData = z.infer<typeof imageGallerySchema>;
