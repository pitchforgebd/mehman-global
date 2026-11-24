import type { z } from "zod";

import type { testimonialsSchema } from "@/sections/testimonials/schema";

export const testimonialsDefaults: z.input<typeof testimonialsSchema> = {
  items: [
    { quote: "What the client said about the work.", name: "Name", role: "Placeholder quote" },
  ],
  autoplaySeconds: 7,
};
