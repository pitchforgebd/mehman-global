import type { z } from "zod";

import type { relatedServicesSchema } from "@/sections/related-services/schema";

export const relatedServicesDefaults: z.input<typeof relatedServicesSchema> = {
  mode: "auto",
  serviceIds: [],
  count: 3,
};
