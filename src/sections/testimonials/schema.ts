import { z } from "zod";

/**
 * Client feedback — docs/03 section 3.1 item 17.
 *
 * No Review schema is emitted: docs/08 section A4 notes that marking up
 * self-hosted testimonials as reviews breaks Google's guidelines.
 */
export const testimonialSchema = z.object({
  quote: z.string().min(1).max(400),
  name: z.string().min(1).max(60),
  role: z.string().max(60).optional(),
  company: z.string().max(60).optional(),
  lang: z.string().max(12).optional(),
});

export const testimonialsSchema = z.object({
  items: z.array(testimonialSchema).min(1).max(6),
  autoplaySeconds: z.number().int().min(4).max(20).default(7),
});

export type TestimonialsData = z.infer<typeof testimonialsSchema>;
