import type { z } from "zod";

import type { formEmbedSchema } from "@/sections/form-embed/schema";

export const formEmbedDefaults: z.input<typeof formEmbedSchema> = { form: "job-order" };
