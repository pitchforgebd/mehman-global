import { z } from "zod";

/**
 * A block of editorial prose — docs/04 section 3.
 *
 * Stored as Tiptap JSON and rendered through the whitelist renderer, never as
 * HTML. `blocks` lets one section hold a few themed passages, each with its
 * own heading, which is how the About and Legal pages are written.
 */
export const richTextBlockSchema = z.object({
  title: z.string().max(120).optional(),
  /** Tiptap JSON. Validated as an object; the renderer drops unknown nodes. */
  body: z.looseObject({ type: z.literal("doc") }),
});

export const richTextSchema = z.object({
  blocks: z.array(richTextBlockSchema).min(1).max(4),
});

export type RichTextData = z.infer<typeof richTextSchema>;
