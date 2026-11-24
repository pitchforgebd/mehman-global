import type { z } from "zod";

import type { missionVisionSchema } from "@/sections/mission-vision/schema";

export const missionVisionDefaults: z.input<typeof missionVisionSchema> = {
  mission: { title: "Our mission", body: "What this company sets out to do." },
  vision: { title: "Our vision", body: "Where it intends to be." },
  values: [],
};
