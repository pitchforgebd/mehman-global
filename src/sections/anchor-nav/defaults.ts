import type { z } from "zod";

import type { anchorNavSchema } from "@/sections/anchor-nav/schema";

export const anchorNavDefaults: z.input<typeof anchorNavSchema> = {
  links: [
    { label: "First section", anchor: "first-section" },
    { label: "Second section", anchor: "second-section" },
  ],
};
