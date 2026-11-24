import type { z } from "zod";

import { doc, p } from "@/content/fixtures/richtext";
import type { richTextSchema } from "@/sections/rich-text/schema";

export const richTextDefaults: z.input<typeof richTextSchema> = {
  blocks: [{ title: "Heading", body: doc(p("Write the paragraph here.")) }],
};
