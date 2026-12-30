import { CARD } from "@/components/site/PhotoCard";
import { MediaImage } from "@/components/site/MediaImage";
import type { ManagedTeamMember } from "@/content/contract";
import { cx } from "@/lib/cx";

/**
 * A person on the Team section and the `/team` page (D-173): an upright photo
 * over the name and the designation. No link: there is no page per person.
 *
 * Without a photo the frame keeps its shape and shows the initials, so a row
 * with one missing picture still lines up and says nothing about a gap.
 */
export function TeamCard({ member }: { member: ManagedTeamMember }) {
  return (
    <article className={cx(CARD, "h-full")} data-theme="default">
      <div className="aspect-4/5 overflow-hidden border-b-4 border-sun bg-paper-2">
        {member.photo ? (
          <MediaImage
            media={member.photo}
            alt={member.photoAlt}
            sizes="(min-width: 1024px) 18rem, (min-width: 640px) 45vw, 70vw"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid h-full place-items-center text-[2.75rem] font-[650] tracking-normal text-brand-deep/70"
          >
            {initials(member.name)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-5 pt-4 pb-5">
        <h3 className="text-[1.2rem] leading-snug font-[650] text-ink">{member.name}</h3>
        <p className="text-base text-ink-2">{member.designation}</p>
      </div>
    </article>
  );
}

/** "Md Rahim Uddin" → "MU": the first and the last word. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}
