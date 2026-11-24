import type { z } from "zod";

import type { statsSchema } from "@/sections/stats/schema";

export const statsDefaults: z.input<typeof statsSchema> = {
  items: [
    { value: 0, display: "0", label: "First figure", unconfirmed: true },
    { value: 0, display: "0", label: "Second figure", unconfirmed: true },
  ],
  credentials: [{ label: "Licence", value: "RL-2337" }],
};
