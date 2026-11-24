import type { z } from "zod";

import type { ctaBandSchema } from "@/sections/cta-band/schema";

export const ctaBandDefaults: z.input<typeof ctaBandSchema> = {
  title: "The line that asks for the next step",
  ctas: [
    { kind: "popup", popup: "consultation", label: "Request a consultation", style: "primary" },
  ],
};
