import type { z } from "zod";

import type { contactPanelSchema } from "@/sections/contact-panel/schema";

export const contactPanelDefaults: z.input<typeof contactPanelSchema> = {
  form: "consultation",
  showOffices: false,
  showHours: true,
};
