import type { z } from "zod";

import type { processStepsSchema } from "@/sections/process-steps/schema";

export const processStepsDefaults: z.input<typeof processStepsSchema> = {
  steps: [
    { title: "First step", text: "What happens, and who does it." },
    { title: "Second step", text: "What happens, and who does it." },
    { title: "Third step", text: "What happens, and who does it." },
  ],
};
