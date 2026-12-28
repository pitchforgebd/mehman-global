import { z } from "zod";

/** A stored rich text document. `RichText` decides what of it is ever drawn. */
const MAX_DOC_CHARS = 200_000;

function hasContent(node: unknown): boolean {
  if (!node || typeof node !== "object") return false;
  const { type, text, content } = node as { type?: unknown; text?: unknown; content?: unknown };
  if (typeof text === "string" && text.trim() !== "") return true;
  if (type === "image" || type === "video") return true;
  return Array.isArray(content) && content.some(hasContent);
}

/** An optional document; one with nothing in it is stored as nothing. */
export const richDocSchema = z
  .strictObject({ type: z.literal("doc"), content: z.array(z.unknown()).default([]) })
  .nullable()
  .refine((doc) => JSON.stringify(doc).length <= MAX_DOC_CHARS, "That text is too long")
  .transform((doc) => (hasContent(doc) ? doc : null));

export type RichDoc = z.output<typeof richDocSchema>;
