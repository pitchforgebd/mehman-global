import type { z } from "zod";

import type { pageHeroSchema } from "@/sections/page-hero/schema";

export const pageHeroDefaults: z.input<typeof pageHeroSchema> = {
  title: "Page title",
  intro: "One or two sentences introducing this page.",
  ctas: [],
  badges: [],
  showBreadcrumb: true,
};
