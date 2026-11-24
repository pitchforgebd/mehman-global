import type { z } from "zod";

import type { cardGridSchema } from "@/sections/card-grid/schema";

export const cardGridDefaults: z.input<typeof cardGridSchema> = {
  columns: 3,
  cards: [
    { icon: "recruitment", title: "First card", text: "What this card is about, in one sentence." },
    { icon: "deployment", title: "Second card", text: "What this card is about, in one sentence." },
    { icon: "assessment", title: "Third card", text: "What this card is about, in one sentence." },
  ],
};
