import { Heading } from "@/components/ui/Heading";
import { PhotoCaption } from "@/components/site/PhotoCaption";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Where we deploy — docs/03 section 3.1 item 8, rebuilt in D-076.
 *
 * **Two shapes for two jobs** (D-076, restyled in D-078). `cards` is the
 * owner's reference design: the photograph with a brand block across its
 * lower-left corner carrying the route code and the country, and the cities,
 * trades and year beneath it. `list` is the departures board — one row per
 * corridor under real column headings — which is what an interior page wants
 * when the data matters more than the picture.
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

  // The origin city and each corridor's note were editable but never printed
  // (D-162); both layouts carry them now.
  const origin = (
    <p className={cx("mt-4 text-sm", body)}>
      Departing from <span className={cx("font-medium", strong)}>{data.origin.city}</span>{" "}
      <span className={cx("text-code", code)}>{data.origin.code}</span>
    </p>
  );

  if (variant === "list") {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <Reveal>
          <Heading id={headingId} {...headingProps(section.heading)} />
          {origin}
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
                {corridor.since || corridor.note ? (
                  <span className={cx("basis-full text-sm", quiet)}>
                    {corridor.since ? (
                      <span className="tabular text-code">Since {corridor.since}</span>
                    ) : null}
                    {corridor.since && corridor.note ? " · " : null}
                    {corridor.note}
                  </span>
                ) : null}
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>
    );
  }

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
        {origin}
      </Reveal>

      <ul className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {data.corridors.map((corridor, index) => (
          <Reveal as="li" key={corridor.code} delay={revealDelay(index)}>
            <PhotoCaption
              brief={`${corridor.country}: work on site`}
              ratio="4/3"
              {...(corridor.image ? { src: corridor.image, alt: "" } : {})}
              eyebrow={
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span>{data.origin.code}</span>
                  <span aria-hidden="true">&rarr;</span>
                  <span className="sr-only">to</span>
                  <span>{corridor.code}</span>
                </span>
              }
              title={corridor.country}
            >
              <p className={cx("text-sm", quiet)}>{corridor.cities.join(", ")}</p>
              <p className={cx("border-t pt-2 text-sm", rule, body)}>{corridor.trades}</p>
              {corridor.note ? <p className={cx("text-sm", quiet)}>{corridor.note}</p> : null}
              {corridor.since ? (
                <span className={cx("tabular text-code", quiet)}>Since {corridor.since}</span>
              ) : null}
            </PhotoCaption>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
