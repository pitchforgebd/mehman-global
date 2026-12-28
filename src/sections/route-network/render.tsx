import NextLink from "next/link";

import { Heading } from "@/components/ui/Heading";
import { MediaImage } from "@/components/site/MediaImage";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { flagFor } from "@/lib/flags";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Where we deploy — docs/03 section 3.1 item 8, D-167.
 *
 * `cards` is the map with a flag per country under it. A card is the flag and
 * the name and nothing else; choosing one opens the CV form. The link goes to
 * the CV page, so it still works before the script has loaded.
 *
 * `list` is for an interior page where the detail matters: flag, country,
 * cities, and what the work is.
 */
export function RouteNetworkSection({ section, ctx, headingId }: SectionProps<"route-network">) {
  const { data, variant } = section;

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
          <ul className="grid grid-cols-2 gap-x-3 gap-y-[1.625rem] sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6">
            {data.corridors.map((corridor, index) => {
              const flag = flagFor(corridor.country);
              return (
                <Reveal as="li" key={corridor.country} delay={revealDelay(index)}>
                  <NextLink
                    href={ctx.linkIndex.pages["candidate-cv-form"] ?? "/candidate-cv-form"}
                    data-popup="cv"
                    className="flex h-full flex-col overflow-hidden rounded-lg bg-paper text-center text-[1.05rem] leading-tight font-[650] text-ink shadow-(--shadow-lift) transition-[transform,box-shadow] duration-(--dur-base) hover:-translate-y-1 hover:shadow-[0_0_0_3px_var(--color-sun)]"
                  >
                    {flag ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a small static SVG
                      <img
                        src={flag}
                        alt=""
                        width={640}
                        height={480}
                        loading="lazy"
                        className="aspect-4/3 w-full border-b border-rule object-cover"
                      />
                    ) : corridor.image ? (
                      <span className="aspect-4/3 border-b border-rule">
                        <MediaImage
                          media={corridor.image}
                          alt=""
                          sizes="(min-width: 1024px) 13rem, 50vw"
                        />
                      </span>
                    ) : null}
                    <span className="grid min-h-[3.875rem] flex-1 place-items-center px-2 py-3">
                      {corridor.country}
                    </span>
                  </NextLink>
                </Reveal>
              );
            })}
          </ul>
        </>
      )}
    </Section>
  );
}
