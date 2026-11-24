import { z } from "zod";

/**
 * The office list — docs/03 section 3.9 item 3.
 *
 * Offices live in settings, so this section only chooses which of them to
 * show. Repeating an address here is how a phone number ends up changed in
 * one place and not the other.
 */
export const officesSchema = z.object({
  mode: z.enum(["all", "selected"]).default("all"),
  officeIds: z.array(z.string().min(1)).max(12).default([]),
});

export type OfficesData = z.infer<typeof officesSchema>;
