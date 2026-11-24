import type { z } from "zod";

import type { officesSchema } from "@/sections/offices/schema";

export const officesDefaults: z.input<typeof officesSchema> = { mode: "all", officeIds: [] };
