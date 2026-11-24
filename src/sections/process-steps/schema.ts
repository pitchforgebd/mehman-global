import { z } from "zod";

/** Numbered steps. An ordered list, because the order is the meaning. */
export const processStepSchema = z.object({
  title: z.string().min(1).max(48),
  text: z.string().min(1).max(180),
  icon: z.string().max(40).optional(),
});

export const processStepsSchema = z.object({
  steps: z.array(processStepSchema).min(3).max(8),
});

export type ProcessStepsData = z.infer<typeof processStepsSchema>;
