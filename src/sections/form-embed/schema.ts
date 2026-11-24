import { z } from "zod";

/**
 * A full form as a section — docs/03 section 3.10.
 *
 * The multi-step job order and the candidate CV form are pages of their own;
 * this is how they are placed. The form itself arrives in Phase 3 and submits
 * for real in Phase 8.
 */
export const formEmbedSchema = z.object({
  form: z.enum(["job-order", "candidate-cv"]),
  intro: z.string().max(320).optional(),
});

export type FormEmbedData = z.infer<typeof formEmbedSchema>;
