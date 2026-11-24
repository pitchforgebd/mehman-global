import type { z } from "zod";

import type { blogFeedSchema } from "@/sections/blog-feed/schema";

export const blogFeedDefaults: z.input<typeof blogFeedSchema> = { count: 3 };
