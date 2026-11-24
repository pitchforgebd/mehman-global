import { z } from "zod";

/**
 * The other services rail — docs/03 section 3.7.
 *
 * `auto` reads the service list and leaves out the page it is on, so a new
 * service appears on every other service page without anyone editing them.
 */
export const relatedServicesSchema = z.object({
  mode: z.enum(["auto", "manual"]).default("auto"),
  serviceIds: z.array(z.string().min(1)).max(6).default([]),
  count: z.number().int().min(2).max(6).default(3),
});

export type RelatedServicesData = z.infer<typeof relatedServicesSchema>;
