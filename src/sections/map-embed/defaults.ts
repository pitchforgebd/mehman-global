import type { z } from "zod";

import type { mapEmbedSchema } from "@/sections/map-embed/schema";

export const mapEmbedDefaults: z.input<typeof mapEmbedSchema> = {
  officeId: "dhaka",
  height: 420,
};
