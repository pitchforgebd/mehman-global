import type { z } from "zod";

import type { pullQuoteSchema } from "@/sections/pull-quote/schema";

export const pullQuoteDefaults: z.input<typeof pullQuoteSchema> = {
  quote: "The sentence worth setting apart from the rest of the page.",
};
