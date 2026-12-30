import NextLink from "next/link";

import { MoreLabel } from "@/components/site/PhotoCard";
import { Heading } from "@/components/ui/Heading";
import { Marquee } from "@/components/motion/Marquee";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { clientCopy } from "@/content/module-copy";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { mediaImgProps } from "@/lib/media-url";
import { resolveOrNull, type LinkIndex } from "@/sections/link";
import type { LogoWallData } from "@/sections/logo-wall/schema";
import type { SectionProps } from "@/sections/render-props";

/**
 * Partner, parent and sister-concern marks — docs/03 section 3.1 items 14-16.
 *
 * Three variants because the three uses are genuinely different: a long
 * partner list scrolls, a small set sits in a grid, and a single parent mark
 * stands alone. The marquee is CSS keyframes and pauses on hover and focus
 * (docs/12 section 3).
 */
export function LogoWallSection({ section, ctx, headingId }: SectionProps<"logo-wall">) {
  const { data, variant } = section;

  // `dashboard` reads the Clients screen, and a card leads to the client's own
  // page, which carries the link to their website (D-168). While the screen is
  // still empty the typed logos are shown, so a site that has not added its
  // first client yet is not left with a heading and nothing under it.
  const fromScreen = data.source === "dashboard" && ctx.managed.clients.length > 0;
  const logos: LogoWallData["logos"] = fromScreen
    ? ctx.managed.clients.map((client) => ({
        name: client.name,
        ...(client.src ? { src: client.src } : {}),
        ...(client.slug
          ? {
              link: {
                kind: "url" as const,
                href: `/clients/${client.slug}`,
                newTab: false,
                label: client.name,
                style: "link" as const,
              },
            }
          : {}),
      }))
    : data.logos;

  if (logos.length === 0) return null;
  const more = fromScreen ? clientCopy.cardLabel : undefined;

  // The clients run in two rows, whatever the layout says: the owner asked for
  // it, however few there are (D-177). Typed logos do when "marquee" is chosen
  // and there are enough of them; otherwise they are cards in a still grid.
  const scrolls =
    variant !== "single" && (fromScreen || (variant === "marquee" && logos.length >= MARQUEE_MIN));
  const shown = variant === "single" ? logos.slice(0, 1) : logos;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      {scrolls ? (
        <Marquee
          className="mt-6"
          rows={marqueeRows(shown).map(({ id, logos: row, turns }) => {
            const cards = (copy: boolean, from: number, to: number) =>
              Array.from({ length: to - from }, (_, turn) =>
                row.map((logo) => (
                  <LogoCard
                    key={`${from + turn}-${logo.name}`}
                    logo={logo}
                    index={ctx.linkIndex}
                    more={more}
                    copy={copy}
                    className="w-48 shrink-0 sm:w-60"
                  />
                )),
              );
            const repeats = id === "two" && shown.length < TWO_SETS_MIN;
            return {
              id,
              seconds: row.length * turns * SECONDS_PER_LOGO,
              // The first turn is the real one; the rest only fill the width.
              // A second row that repeats the first is a repeat from the start.
              items: (
                <>
                  {repeats ? null : cards(false, 0, 1)}
                  <div aria-hidden="true" className="contents">
                    {cards(true, repeats ? 0 : 1, turns)}
                  </div>
                </>
              ),
              copy: cards(true, 0, turns),
            };
          })}
        />
      ) : (
        <ul className="mt-[2.125rem] grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {shown.map((logo) => (
            <li key={logo.name}>
              <LogoCard logo={logo} index={ctx.linkIndex} more={more} />
            </li>
          ))}
        </ul>
      )}

      {data.note ? (
        <p className="mt-6 text-[0.95rem] text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
          {data.note}
        </p>
      ) : null}
    </Section>
  );
}

/** The fewest typed logos that read as a moving band rather than one repeating. */
const MARQUEE_MIN = 6;
/** From here each row has logos of its own; below it both rows carry them all. */
const TWO_SETS_MIN = 8;
/** Cards needed to fill the widest page once. */
const ROW_CARDS = 8;
/** Slow enough to read a name as it passes. */
const SECONDS_PER_LOGO = 7;

type Logos = LogoWallData["logos"];

function marqueeRows(logos: Logos): { id: string; logos: Logos; turns: number }[] {
  const split = logos.length >= TWO_SETS_MIN;
  const rows = split
    ? [logos.filter((_, n) => n % 2 === 0), logos.filter((_, n) => n % 2 === 1)]
    : [logos, [...logos].reverse()];
  return rows.map((row, n) => ({
    id: n === 0 ? "one" : "two",
    logos: row,
    turns: Math.ceil(ROW_CARDS / row.length),
  }));
}

function LogoCard({
  logo,
  index,
  more,
  copy = false,
  className,
}: {
  logo: LogoWallData["logos"][number];
  index: LinkIndex;
  /** Said under the logo when the card opens the client's own page. */
  more?: string | undefined;
  /** A repeat in the moving rows: it can be clicked, and Tab passes it by. */
  copy?: boolean;
  className?: string;
}) {
  const card = cx(
    "grid h-full min-h-[9.5rem] justify-items-center gap-[1.125rem] rounded-sm border border-rule bg-paper px-3 pt-[1.125rem] pb-3.5 shadow-(--shadow-lift) sm:px-5 sm:pt-[1.625rem] sm:pb-[1.125rem]",
    more ? "content-between" : "content-center",
    className,
  );
  const mark = logo.src ? (
    // eslint-disable-next-line @next/next/no-img-element -- see MediaImage
    <img
      {...mediaImgProps(logo.src)}
      sizes="240px"
      alt={logo.name}
      loading="lazy"
      className="h-20 w-full object-contain sm:h-[6.75rem]"
    />
  ) : (
    <span className="text-center font-[650] text-ink">{logo.name}</span>
  );

  const resolved = logo.link ? resolveOrNull(logo.link, index) : null;
  if (!resolved) return <div className={card}>{mark}</div>;

  return (
    <NextLink
      href={resolved.href}
      {...(copy ? { tabIndex: -1, prefetch: false } : {})}
      {...(resolved.target ? { target: resolved.target } : {})}
      {...(resolved.rel ? { rel: resolved.rel } : {})}
      {...(resolved.popup ? { "data-popup": resolved.popup } : {})}
      className={cx(
        card,
        "group/card transition-[transform,box-shadow] duration-(--dur-base) hover:-translate-y-1 hover:shadow-(--shadow-lift-hover)",
      )}
    >
      {mark}
      {more ? <MoreLabel>{more}</MoreLabel> : null}
    </NextLink>
  );
}
