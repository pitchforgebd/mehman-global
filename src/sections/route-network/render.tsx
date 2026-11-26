import { Heading } from "@/components/ui/Heading";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Where we deploy — docs/03 section 3.1 item 8, rebuilt in D-076.
 *
 * **A departures board, not a card grid.** This is the section the home page
 * is about after the services, and it was six bordered cards with a photograph
 * in each — the same object the card grid and the process steps were both
 * rendering, three times down one page. A corridor list is tabular data:
 * destination, cities, trades, year opened. So it is set as a board, with the
 * photograph as the strip at the head of each row.
 *
 * The drawn corridor map and the deployment ledger that used to sit above it
 * were removed at the owner's request (D-049) — with placeholder figures in
 * both, they claimed more than the page can support.
 *
 * Nothing here is a tint over the band. A `paper/5` wash looked identical to
 * this and lifted the background to a surface where the route code measures
 * 4.43:1 and fails; it is D-039's rule again — a tint makes a new surface, and
 * the accent has to be checked against it.
 */
export function RouteNetworkSection({ section, headingId }: SectionProps<"route-network">) {
  const { data, variant } = section;
  const inverse = section.theme === "inverse";

  const rule = inverse ? "border-paper/15" : "border-rule";
  const code = inverse ? "text-brand-on-band" : "text-brand-deep";
  const strong = inverse ? "text-paper" : "text-ink";
  const quiet = inverse ? "text-paper/70" : "text-ink-3";
  const body = inverse ? "text-paper/80" : "text-ink-2";

  /** `DAC → RUH`, as one unit so it never wraps mid-route. */
  const route = (destination: string) => (
    <span className={cx("inline-flex items-center gap-1.5 text-code whitespace-nowrap", code)}>
      <span>{data.origin.code}</span>
      <span aria-hidden="true">&rarr;</span>
      <span className="sr-only">to</span>
      <span>{destination}</span>
    </span>
  );

  if (variant === "list") {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <Reveal>
          <Heading id={headingId} {...headingProps(section.heading)} />
        </Reveal>

        <ul
          className={cx(
            "mt-10 divide-y border-t",
            rule,
            inverse ? "divide-paper/15" : "divide-rule",
          )}
        >
          {data.corridors.map((corridor, index) => (
            <Reveal as="li" key={corridor.code} delay={revealDelay(index)} distance={10}>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-4">
                {route(corridor.code)}
                <span className={cx("font-medium", strong)}>{corridor.country}</span>
                <span className={cx("text-sm", quiet)}>{corridor.cities.join(", ")}</span>
                <span className={cx("ml-auto text-sm", body)}>{corridor.trades}</span>
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>
    );
  }

  /**
   * One grid shape for the whole board, so the columns line up down the page
   * rather than each row deciding for itself. Below `lg` the row stacks and
   * the photograph becomes a banner across the top of it.
   */
  const row =
    "grid gap-x-6 gap-y-3 lg:grid-cols-[6rem_minmax(0,13rem)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-center";

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <div className="mt-10">
        {/* The board's own column headings. Hidden below lg, where each row
            stacks and labels itself by position instead. */}
        <div
          aria-hidden="true"
          className={cx(row, "hidden border-b pb-3 lg:grid", rule, "text-label", quiet)}
        >
          <span />
          <span>Destination</span>
          <span>Cities</span>
          <span>Trades</span>
          <span className="text-right">Since</span>
        </div>

        <ul className={cx("border-t lg:border-t-0", rule)}>
          {data.corridors.map((corridor, index) => (
            <Reveal
              as="li"
              key={corridor.code}
              delay={revealDelay(index)}
              distance={10}
              className={cx("group/row border-b", rule)}
            >
              <div className={cx(row, "py-5")}>
                {corridor.image ? (
                  /* eslint-disable-next-line @next/next/no-img-element -- plain
                     file until the media library lands in Phase 4. */
                  <img
                    src={corridor.image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="h-28 w-full rounded-sm object-cover opacity-85 transition-opacity duration-(--dur-fast) group-hover/row:opacity-100 lg:h-16"
                  />
                ) : (
                  <span />
                )}

                <div className="flex flex-col gap-1">
                  {route(corridor.code)}
                  <h3 className={cx("text-lg font-medium", strong)}>{corridor.country}</h3>
                </div>

                <p className={cx("text-sm", quiet)}>{corridor.cities.join(", ")}</p>
                <p className={cx("text-sm", body)}>{corridor.trades}</p>

                {corridor.since ? (
                  <span className={cx("tabular text-code lg:text-right", quiet)}>
                    <span className="lg:sr-only">Since </span>
                    {corridor.since}
                  </span>
                ) : (
                  <span />
                )}
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </Section>
  );
}
