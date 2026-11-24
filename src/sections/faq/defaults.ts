import type { z } from "zod";

import type { faqSchema } from "@/sections/faq/schema";

export const faqDefaults: z.input<typeof faqSchema> = {
  items: [{ question: "A question employers ask", answer: "The answer, in full." }],
};
