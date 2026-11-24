import type { z } from "zod";

import type { featureListSchema } from "@/sections/feature-list/schema";

export const featureListDefaults: z.input<typeof featureListSchema> = {
  items: [
    { icon: "check", title: "First point", text: "What it means for the reader." },
    { icon: "check", title: "Second point", text: "What it means for the reader." },
  ],
};
