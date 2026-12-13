import { z } from "zod";

import { sourceSchema } from "@/sections/source";

/**
 * Licences, certificates and demand letters — docs/03 sections 3.4 to 3.6.
 *
 * Grouped, because that is how they are asked about: an employer wants the
 * licence, not page four of a folder. Every document names its issuer so the
 * page is verifiable rather than decorative, and the editor note about
 * redacting personal data lives on the field itself (docs/03 section 3.5).
 */
export const documentSchema = z.object({
  title: z.string().min(1).max(120),
  issuer: z.string().max(80).optional(),
  number: z.string().max(40).optional(),
  year: z.string().max(8).optional(),
  pages: z
    .array(z.object({ src: z.string().min(1), alt: z.string().min(1).max(200) }))
    .min(1)
    .max(12),
  pdf: z.string().optional(),
  note: z.string().max(160).optional(),
});

export const documentGallerySchema = z.object({
  source: sourceSchema,
  /** Used when `source` is `manual`; ignored otherwise. */
  groups: z
    .array(
      z.object({ title: z.string().min(1).max(80), items: z.array(documentSchema).min(1).max(20) }),
    )
    .max(8)
    .default([]),
});

export type DocumentGalleryData = z.infer<typeof documentGallerySchema>;
