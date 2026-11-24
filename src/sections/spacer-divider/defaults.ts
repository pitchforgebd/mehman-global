import type { z } from "zod";

import type { spacerDividerSchema } from "@/sections/spacer-divider/schema";

export const spacerDividerDefaults: z.input<typeof spacerDividerSchema> = { size: "medium" };
