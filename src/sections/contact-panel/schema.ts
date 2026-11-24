import { z } from "zod";

/**
 * Contact details, with or without a form — docs/03 section 3.1 item 20.
 *
 * The form itself is wired in Phase 3 and submits for real in Phase 8; this
 * section decides which form appears and what sits beside it.
 */
export const contactPanelSchema = z.object({
  form: z.enum(["contact", "consultation", "job-demand-quick", "none"]).default("consultation"),
  showOffices: z.boolean().default(false),
  showHours: z.boolean().default(true),
  note: z.string().max(200).optional(),
});

export type ContactPanelData = z.infer<typeof contactPanelSchema>;
