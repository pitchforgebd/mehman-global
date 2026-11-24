import type { z } from "zod";

import { doc, p } from "@/content/fixtures/richtext";
import type { leaderMessageSchema } from "@/sections/leader-message/schema";

export const leaderMessageDefaults: z.input<typeof leaderMessageSchema> = {
  media: { brief: "Portrait of the managing director", ratio: "3/4" },
  name: "Name",
  title: "Managing Director",
  message: doc(p("The message to employers and candidates.")),
};
