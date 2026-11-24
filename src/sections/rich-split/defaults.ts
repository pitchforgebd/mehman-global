import type { z } from "zod";

import type { richSplitSchema } from "@/sections/rich-split/schema";

export const richSplitDefaults: z.input<typeof richSplitSchema> = {
  media: { brief: "Photograph for this section", ratio: "4/3" },
  body: ["A paragraph explaining this part of the business."],
  bullets: [],
  badges: [],
};
