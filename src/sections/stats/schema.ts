import { z } from "zod";

/**
 * A figure in the manifest strip. `unconfirmed` marks data the client owes us,
 * and it is rendered on screen — these are material claims for a licensed
 * agency and must not be mistaken for verified numbers.
 */
export const statSchema = z.object({
  value: z.number().nonnegative(),
  display: z.string().min(1).max(16),
  label: z.string().min(1).max(40),
  note: z.string().max(60).optional(),
  unconfirmed: z.boolean().default(false),
});

export const statsSchema = z.object({
  items: z.array(statSchema).min(2).max(6),
  /** Closes the band with who is making the claim, e.g. LICENCE RL-2337. */
  credentials: z
    .array(z.object({ label: z.string().max(24), value: z.string().max(32) }))
    .max(3)
    .default([]),
  footnote: z.string().max(140).optional(),
});

export type StatsData = z.infer<typeof statsSchema>;
