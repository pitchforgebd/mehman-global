import { z } from "zod";

/**
 * Questions and answers — docs/03 section 3.7.
 *
 * Emits FAQPage JSON-LD (docs/08), which is why the answer is plain text
 * rather than rich text: structured data carries no markup, and keeping one
 * source for both avoids the answer and the snippet drifting apart.
 */
export const faqItemSchema = z.object({
  question: z.string().min(1).max(160),
  answer: z.string().min(1).max(600),
});

export const faqSchema = z.object({
  items: z.array(faqItemSchema).min(1).max(12),
});

export type FaqData = z.infer<typeof faqSchema>;
