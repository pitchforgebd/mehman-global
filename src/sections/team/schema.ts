import { z } from "zod";

/**
 * The Team section (D-173). The people and the heading are kept on the Team
 * screen, so the section itself only says whether to offer "View all team".
 */
export const teamSchema = z.object({
  showAllLink: z.boolean().default(true),
});

export type TeamData = z.infer<typeof teamSchema>;
