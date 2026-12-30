import { Heading } from "@/components/ui/Heading";
import { CountryGrid, type CountryCard } from "@/components/site/CountryGrid";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { ButtonLink } from "@/components/ui/Button";
import { countryCard, countryCopy } from "@/content/module-copy";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { flagFor } from "@/lib/flags";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Where we deploy — docs/03 section 3.1 item 8, D-167.
 *
 * `cards` is the map with a flag per country under it. A card leads to the
 * country's own page, and the button to all of them (D-170).
 *
 * `list` is for an interior page where the detail matters: flag, country,
 * cities, and what the work is.
 */
/** One full row of the grid on a computer. */
const HOME_COUNTRIES = 6;

export function RouteNetworkSection({ section, ctx, headingId }: SectionProps<"route-network">) {
  const { data } = section;
  const { variant } = section;
  // The Countries screen, once it has any, replaces the flags typed here. The
  // detailed list is a page's own and keeps what was typed (D-168).
  const kept = variant === "cards" ? ctx.managed.countries : [];
  if (variant === "cards" && ctx.managed.allHidden?.includes("countries")) return null;
  const cards: CountryCard[] =
    kept.length > 0
      ? kept
          .filter((country) => country.group === "active")
          .slice(0, HOME_COUNTRIES)
          .map(countryCard)
      : data.corridors.map((corridor) => ({
          name: corridor.country,
          flag: flagFor(corridor.country) ? undefined : corridor.image,
        }));

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
        {variant === "list" ? (
          <p className="mt-4 text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
            Departing from {data.origin.city} ({data.origin.code})
          </p>
        ) : null}
      </Reveal>

      {variant === "list" ? (
        <ul className="mt-[clamp(1.75rem,4vw,3.25rem)] grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.corridors.map((corridor, index) => {
            const flag = flagFor(corridor.country);
            const detail = [corridor.trades, corridor.note].filter(Boolean);
            return (
              <Reveal
                as="li"
                key={corridor.country}
                delay={revealDelay(index)}
                className="overflow-hidden rounded-lg bg-paper text-ink shadow-(--shadow-lift)"
              >
                <div className="flex items-center gap-4 px-[1.375rem] py-5">
                  {flag ? (
                    // eslint-disable-next-line @next/next/no-img-element -- a small static SVG
                    <img
                      src={flag}
                      alt=""
                      width={64}
                      height={48}
                      loading="lazy"
                      className="h-12 w-16 shrink-0 rounded-xs object-cover ring-1 ring-ink/15"
                    />
                  ) : null}
                  <div>
                    <h3 className="text-h3">{corridor.country}</h3>
                    <p className="text-base text-ink-2">
                      {corridor.cities.join(", ")}
                      {corridor.code ? ` (${corridor.code})` : ""}
                    </p>
                  </div>
                </div>
                {detail.length > 0 || corridor.since ? (
                  <div className="border-t border-rule px-[1.375rem] pt-3.5 pb-[1.125rem] text-base">
                    {detail.map((line) => (
                      <p key={line} className="font-[550]">
                        {line}
                      </p>
                    ))}
                    {corridor.since ? <p className="text-ink-2">Since {corridor.since}</p> : null}
                  </div>
                ) : null}
              </Reveal>
            );
          })}
        </ul>
      ) : (
        <>
          {/* A file rather than inline markup: 90 KB of coastline would be sent
              twice with every page, and as a file it is cached once. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG */}
          <img
            src="/img/deploy-map.svg"
            alt="Map of the deployment routes from Bangladesh to the Gulf and Malaysia"
            width={1140}
            height={560}
            loading="lazy"
            className="mt-8 mb-6 h-auto w-full"
          />
          <CountryGrid countries={cards} />
          {kept.length > 0 ? (
            <div className="mt-[1.875rem]">
              <ButtonLink href={countryCopy.path} size="lg">
                {countryCopy.viewAll(kept.length)}
              </ButtonLink>
            </div>
          ) : null}
        </>
      )}
    </Section>
  );
}
