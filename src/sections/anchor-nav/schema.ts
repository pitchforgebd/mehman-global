import { z } from "zod";

/**
 * Jump links to sections further down the same page — docs/03 section 3.3.
 *
 * Each anchor must match a section's `anchor` on this page; the fixtures test
 * asserts it, because a jump link to nothing is the same defect as `href="#"`.
 */
export const anchorNavSchema = z.object({
  links: z
    .array(
      z.object({
        label: z.string().min(1).max(60),
        anchor: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "An anchor is a slug, without the '#'"),
      }),
    )
    .min(2)
    .max(8),
});

export type AnchorNavData = z.infer<typeof anchorNavSchema>;
