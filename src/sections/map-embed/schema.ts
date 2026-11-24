import { z } from "zod";

/**
 * Head office location — docs/03 section 3.1 item 19.
 *
 * `officeId` points at an office in settings rather than repeating the
 * address, so the map and the footer cannot disagree about where the company
 * is. The embed is lazy but visible: a map behind a button is a blank box
 * (D-050).
 */
export const mapEmbedSchema = z.object({
  officeId: z.string().min(1),
  height: z.number().int().min(240).max(640).default(420),
});

export type MapEmbedData = z.infer<typeof mapEmbedSchema>;
