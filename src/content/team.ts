import { z } from "zod";

/**
 * The words above the team cards on Home and at the top of `/team` (D-173).
 *
 * Kept on the Team screen, not in the section, so one edit renames both. The
 * defaults are what a site shows before anyone opens that screen.
 */
export const teamHeadingSchema = z.object({
  eyebrow: z.string().trim().max(40, "Keep this to 40 characters"),
  title: z.string().trim().min(1, "Enter a title").max(80, "Keep this to 80 characters"),
  intro: z.string().trim().max(220, "Keep this to 220 characters"),
});

export type TeamHeading = z.infer<typeof teamHeadingSchema>;

export const TEAM_HEADING: TeamHeading = {
  eyebrow: "Our team",
  title: "The people who hold your file",
  intro: "From the demand letter to the arrival report, these are the people you will deal with.",
};

/** The stored heading, or the defaults when there is none or it no longer validates. */
export function readTeamHeading(data: unknown): TeamHeading {
  const parsed = teamHeadingSchema.safeParse(data);
  return parsed.success ? parsed.data : TEAM_HEADING;
}

/** Cards in the Home carousel when nobody is marked for it. */
export const TEAM_HOME_FALLBACK = 8;

export const teamCopy = {
  path: "/team",
  viewAll: "View all team",
  metaDescription: (agency: string) =>
    `The people at ${agency} who run recruitment, from the demand letter to departure.`,
  empty: "Our team will be introduced here soon.",
} as const;
