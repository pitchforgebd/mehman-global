import { TrackCarousel } from "@/components/motion/TrackCarousel";
import { Reveal } from "@/components/motion/Reveal";
import { TeamCard } from "@/components/site/TeamCard";
import { ButtonLink } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import type { ManagedTeamMember } from "@/content/contract";
import { TEAM_HOME_FALLBACK, teamCopy } from "@/content/team";
import { envelopeProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * The people, sliding, under the heading kept on the Team screen (D-173).
 *
 * The carousel is `TrackCarousel`: native scrolling with snap points, so every
 * card is in the server HTML and reachable with no script.
 */
export function TeamSection({ section, ctx, headingId }: SectionProps<"team">) {
  const people = homeTeam(ctx.managed.team);
  if (people.length === 0) return null;
  const { eyebrow, title, intro } = ctx.managed.teamHeading;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading
          id={headingId}
          title={title}
          {...(eyebrow ? { eyebrow } : {})}
          {...(intro ? { subtitle: intro } : {})}
        />
      </Reveal>
      <TrackCarousel
        className="mt-[clamp(1.75rem,4vw,3.25rem)]"
        label={title}
        perView={4}
        tone={section.theme === "inverse" ? "inverse" : "default"}
        items={people.map((member) => (
          <TeamCard key={member.id} member={member} />
        ))}
      />
      {section.data.showAllLink ? (
        <div className="mt-[clamp(1.75rem,3vw,2.5rem)] flex justify-center">
          <ButtonLink href={teamCopy.path} size="lg" icon="arrowRight">
            {teamCopy.viewAll}
          </ButtonLink>
        </div>
      ) : null}
    </Section>
  );
}

/** Those marked for the home page, or the first few when nobody is. */
export function homeTeam(team: readonly ManagedTeamMember[]): readonly ManagedTeamMember[] {
  const marked = team.filter((member) => member.showOnHome);
  return marked.length > 0 ? marked : team.slice(0, TEAM_HOME_FALLBACK);
}
