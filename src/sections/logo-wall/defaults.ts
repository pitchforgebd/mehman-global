import type { z } from "zod";

import type { logoWallSchema } from "@/sections/logo-wall/schema";

export const logoWallDefaults: z.input<typeof logoWallSchema> = {
  logos: [{ name: "Partner name" }],
  note: "Placeholder names. Replaced with the client's real logos before launch.",
};
