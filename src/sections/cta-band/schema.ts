import { z } from "zod";

import { linkValueSchema } from "@/sections/link";
import { mediaSchema } from "@/sections/media";

/** One line, one or two ways to act on it. */
export const ctaBandSchema = z.object({
  title: z.string().min(1).max(120),
  text: z.string().max(240).optional(),
  ctas: z.array(linkValueSchema).min(1).max(2),
  media: mediaSchema.optional(),
});

export type CtaBandData = z.infer<typeof ctaBandSchema>;
