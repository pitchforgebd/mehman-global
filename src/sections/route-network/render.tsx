import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { revealDelay } from "@/lib/reveal-delay";
import type { EnvelopeData } from "@/sections/types";
import type { routeNetworkSchema } from "@/sections/schemas";

/**
 * Where we deploy — docs/03 section 3.1 item 8.
 *
 * Six corridor cards on the band: a photograph, then the route code, the
 * country, the cities, the trades and the year. The drawn corridor map and the
 * deployment ledger that used to sit above them were removed at the owner's
 * request (D-049) — with placeholder figures in both, they claimed more than
 * the page can support.
 *
 * The card surface is darker than the band, not lighter. A `paper/5` wash
 * looked identical but lifted the background to #134d34, where the route code
 * measures 4.43:1 and fails — axe caught it on WebKit only because that is
 * where the card happened to be laid out first. It is D-039's rule again: a
 * tint makes a new surface, and the accent has to be checked against it.
 */
export function RouteNetworkSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof routeNetworkSchema>;
  envelope: EnvelopeData;
  headingId: string;
}) {
  return (
    <Section
      theme={envelope.theme}
      spacing={envelope.spacing}
      labelledBy={headingId}
      {...(envelope.backgroundImage ? { backgroundImage: envelope.backgroundImage } : {})}
    >
      <Reveal>
        <Heading
          id={headingId}
          {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
          {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
          {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
        />
      </Reveal>

      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.corridors.map((corridor, index) => (
          <Reveal
            as="li"
            key={corridor.code}
            delay={revealDelay(index)}
            className="group/corridor overflow-hidden rounded-lg border border-paper/15 bg-ink/15 transition-colors duration-(--dur-fast) hover:border-paper/35"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- plain file
                until the media library lands in Phase 4. */}
            <img
              src={corridor.image}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="h-36 w-full object-cover opacity-85 transition-[opacity,transform] duration-(--dur-slow) ease-(--ease-out-soft) group-hover/corridor:scale-[1.03] group-hover/corridor:opacity-100"
            />

            <div className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-code text-brand-on-band">
                    <span>{data.origin.code}</span>
                    <span aria-hidden="true">&rarr;</span>
                    <span className="sr-only">to</span>
                    <span>{corridor.code}</span>
                  </span>
                  <h3 className="mt-1.5 text-lg font-medium text-paper">{corridor.country}</h3>
                </div>
                {corridor.since ? (
                  <span className="tabular shrink-0 text-code text-paper/70">
                    since {corridor.since}
                  </span>
                ) : null}
              </div>

              <p className="flex items-start gap-2 text-sm text-paper/70">
                <Icon name="location" size="sm" decorative className="mt-0.5 shrink-0" />
                {corridor.cities.join(", ")}
              </p>
              <p className="border-t border-paper/15 pt-3 text-sm text-paper/80">
                {corridor.trades}
              </p>
            </div>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
