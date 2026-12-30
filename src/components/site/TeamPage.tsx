import { BlogHeader } from "@/components/site/blog";
import { TeamCard } from "@/components/site/TeamCard";
import { Section } from "@/components/ui/Section";
import type { Crumb, ManagedContent } from "@/content/contract";
import { teamCopy } from "@/content/team";

/** "Home › Our team": the crumb is the section's own label, so it renames with it. */
export function teamCrumbs(heading: ManagedContent["teamHeading"]): Crumb[] {
  return [{ label: "Home", href: "/" }, { label: heading.eyebrow || heading.title }];
}

/** `/team`: everyone shown on the website, in the Team screen's order (D-173). */
export function TeamListPage({
  team,
  heading,
}: {
  team: ManagedContent["team"];
  heading: ManagedContent["teamHeading"];
}) {
  return (
    <>
      <BlogHeader
        crumbs={teamCrumbs(heading)}
        {...(heading.eyebrow ? { eyebrow: heading.eyebrow } : {})}
        title={heading.title}
        {...(heading.intro ? { intro: heading.intro } : {})}
      />
      <Section spacing="default">
        {team.length > 0 ? (
          <ul className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {team.map((member) => (
              <li key={member.id}>
                <TeamCard member={member} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="measure text-[1.12rem] text-ink-2">{teamCopy.empty}</p>
        )}
      </Section>
    </>
  );
}
