import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Where we deploy — docs/03 section 3.1 item 8.
 *
 * Corridor cards with a photograph each, or a compact list for a service
 * page. The drawn corridor map and the deployment ledger that used to sit
 * above them were removed at the owner's request (D-049) — with placeholder
 * figures in both, they claimed more than the page can support.
 *
 * The card surface is darker than the band, not lighter: a `paper/5` wash
 * looked identical but lifted the background to a surface where the route code
 * measures 4.43:1 and fails. It is D-039's rule again — a tint makes a new
 * surface, and the accent has to be checked against it.
 */
export function RouteNetworkSection({ section, headingId }: SectionProps<"route-network">) {
  const { data, variant } = section;
  const inverse = section.theme === "inverse";

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      {variant === "list" ? (
        <ul
          className={cx(
            "mt-10 divide-y border-t",
            inverse ? "divide-paper/15 border-paper/15" : "divide-rule border-rule",
          )}
        >
          {data.corridors.map((corridor, index) => (
            <Reveal as="li" key={corridor.code} delay={revealDelay(index)} distance={10}>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-4">
                <span
                  className={cx(
                    "inline-flex items-center gap-1.5 text-code",
                    inverse ? "text-brand-on-band" : "text-brand-deep",
                  )}
                >
                  <span>{data.origin.code}</span>
                  <span aria-hidden="true">&rarr;</span>
                  <span className="sr-only">to</span>
                  <span>{corridor.code}</span>
                </span>
                <span className={cx("font-medium", inverse ? "text-paper" : "text-ink")}>
                  {corridor.country}
                </span>
                <span className={cx("text-sm", inverse ? "text-paper/70" : "text-ink-3")}>
                  {corridor.cities.join(", ")}
                </span>
                <span className={cx("ml-auto text-sm", inverse ? "text-paper/80" : "text-ink-2")}>
                  {corridor.trades}
                </span>
              </div>
            </Reveal>
          ))}
        </ul>
      ) : (
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.corridors.map((corridor, index) => (
            <Reveal
              as="li"
              key={corridor.code}
              delay={revealDelay(index)}
              className={cx(
                "group/corridor overflow-hidden rounded-lg border transition-colors duration-(--dur-fast)",
                inverse
                  ? "border-paper/15 bg-ink/15 hover:border-paper/35"
                  : "border-rule bg-paper shadow-(--shadow-card) hover:border-brand",
              )}
            >
              {corridor.image ? (
                /* eslint-disable-next-line @next/next/no-img-element -- plain
                   file until the media library lands in Phase 4. */
                <img
                  src={corridor.image}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="h-36 w-full object-cover opacity-85 transition-[opacity,transform] duration-(--dur-slow) ease-(--ease-out-soft) group-hover/corridor:scale-[1.03] group-hover/corridor:opacity-100"
                />
              ) : null}

              <div className="flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={cx(
                        "inline-flex items-center gap-1.5 text-code",
                        inverse ? "text-brand-on-band" : "text-brand-deep",
                      )}
                    >
                      <span>{data.origin.code}</span>
                      <span aria-hidden="true">&rarr;</span>
                      <span className="sr-only">to</span>
                      <span>{corridor.code}</span>
                    </span>
                    <h3
                      className={cx(
                        "mt-1.5 text-lg font-medium",
                        inverse ? "text-paper" : "text-ink",
                      )}
                    >
                      {corridor.country}
                    </h3>
                  </div>
                  {corridor.since ? (
                    <span
                      className={cx(
                        "tabular shrink-0 text-code",
                        inverse ? "text-paper/70" : "text-ink-3",
                      )}
                    >
                      since {corridor.since}
                    </span>
                  ) : null}
                </div>

                <p
                  className={cx(
                    "flex items-start gap-2 text-sm",
                    inverse ? "text-paper/70" : "text-ink-3",
                  )}
                >
                  <Icon name="location" size="sm" decorative className="mt-0.5 shrink-0" />
                  {corridor.cities.join(", ")}
                </p>
                <p
                  className={cx(
                    "border-t pt-3 text-sm",
                    inverse ? "border-paper/15 text-paper/80" : "border-rule text-ink-2",
                  )}
                >
                  {corridor.trades}
                </p>
              </div>
            </Reveal>
          ))}
        </ul>
      )}
    </Section>
  );
}
