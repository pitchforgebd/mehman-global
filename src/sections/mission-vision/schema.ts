import { z } from "zod";

/** Mission, vision and the values under them — docs/03 section 3.2 item 7. */
export const missionVisionSchema = z.object({
  mission: z.object({ title: z.string().min(1).max(60), body: z.string().min(1).max(600) }),
  vision: z.object({ title: z.string().min(1).max(60), body: z.string().min(1).max(600) }),
  values: z
    .array(
      z.object({
        icon: z.string().max(40).optional(),
        title: z.string().min(1).max(48),
        text: z.string().max(180).optional(),
      }),
    )
    .max(6)
    .default([]),
});

export type MissionVisionData = z.infer<typeof missionVisionSchema>;
