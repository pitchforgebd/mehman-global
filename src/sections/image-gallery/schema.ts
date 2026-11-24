import { z } from "zod";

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
  images: z.array(galleryImageSchema).min(1).max(40),
  lightbox: z.boolean().default(true),
});

export type ImageGalleryData = z.infer<typeof imageGallerySchema>;
