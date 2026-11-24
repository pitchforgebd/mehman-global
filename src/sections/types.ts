import { z } from "zod";

/**
 * The section envelope — docs/04 section 2.
 *
 * Every section carries the same outer shape; only `data` differs, and that is
 * validated by the section type's own schema. Phase 7's editor reads these same
 * schemas, so a section that renders from a fixture will render from the CMS.
 */
export const headingSchema = z.object({
  eyebrow: z.string().max(60).optional(),
  title: z.string().max(160).optional(),
  subtitle: z.string().max(320).optional(),
  align: z.enum(["start", "center"]).default("start"),
});

export type HeadingData = z.infer<typeof headingSchema>;

export const envelopeSchema = z.object({
  heading: headingSchema.optional(),
  theme: z.enum(["default", "muted", "inverse"]).default("default"),
  spacing: z.enum(["default", "compact", "none-top", "none-bottom", "none"]).default("default"),
  /** Optional background photograph with a parallax drift. */
  backgroundImage: z.string().optional(),
});

export type EnvelopeData = z.infer<typeof envelopeSchema>;

/**
 * A link, stored by intent rather than as a bare href — docs/04 section 3.
 *
 * Phase 4 resolves `page` and `post` by id so changing a slug never breaks a
 * link. Until the database exists, fixtures use `url` with a real path. An href
 * of "#" is rejected: that was one of the reference site's defects (docs/00
 * section 6).
 */
export const linkSchema = z.object({
  label: z.string().min(1).max(60),
  href: z
    .string()
    .min(1)
    .refine((value) => value !== "#", "A link must have a real destination, never '#'"),
  style: z.enum(["primary", "secondary", "link"]).default("primary"),
  newTab: z.boolean().default(false),
});

export type LinkData = z.infer<typeof linkSchema>;

/** A value the client has not confirmed yet, marked so it cannot ship by accident. */
export const unconfirmed = z.boolean().default(false);
