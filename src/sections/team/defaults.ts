import type { z } from "zod";

import type { teamSchema } from "@/sections/team/schema";

export const teamDefaults: z.input<typeof teamSchema> = { showAllLink: true };
