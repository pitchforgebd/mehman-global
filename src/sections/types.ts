import { z } from "zod";

/**
 * The section envelope — docs/04 section 2.
 *
 * Every section carries the same outer shape; only `data` differs, and that is
 * validated by the section type's own schema. Phase 7's editor reads these same
 * schemas, so a section that renders from a fixture renders from the CMS.
 */
export const headingSchema = z.object({
  eyebrow: z.string().max(60).optional(),
  title: z.string().max(160).optional(),
  subtitle: z.string().max(320).optional(),
  align: z.enum(["start", "center"]).default("start"),
});

export type HeadingData = z.infer<typeof headingSchema>;

export const SECTION_THEMES = ["default", "muted", "inverse"] as const;
export const SECTION_SPACINGS = [
  "spacious",
  "default",
  "compact",
  "none-top",
  "none-bottom",
  "none",
] as const;

export const envelopeSchema = z.object({
  heading: headingSchema.optional(),
  theme: z.enum(SECTION_THEMES).default("default"),
  spacing: z.enum(SECTION_SPACINGS).default("default"),
  /** Optional background photograph with a parallax drift. */
  backgroundImage: z.string().optional(),
});

export type EnvelopeData = z.infer<typeof envelopeSchema>;

/**
 * The fields every section instance carries alongside its envelope.
 *
 * `anchor` is what `anchor-nav` links to, and `isVisible` is how an editor
 * takes a section off the page without deleting the content in it.
 */
export const instanceSchema = z.object({
  id: z.string().min(1),
  anchor: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]*$/, "An anchor is a slug, without the '#'")
    .optional(),
  isVisible: z.boolean().default(true),
});

/**
 * Builds one member of the section union: instance fields, envelope, a literal
 * `type`, the type's own variants, and its `data` schema.
 *
 * Variants are declared per type (docs/04 section 1) and the first is the
 * default, so a section added in the CMS renders before anyone picks one.
 */
export function sectionInstance<
  const T extends string,
  const V extends readonly [string, ...string[]],
  D extends z.ZodType,
>(type: T, variants: V, data: D) {
  return instanceSchema.extend(envelopeSchema.shape).extend({
    type: z.literal(type),
    variant: z.enum(variants).default(variants[0]),
    data,
  });
}
