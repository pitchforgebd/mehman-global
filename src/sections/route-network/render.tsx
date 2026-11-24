import type { z } from "zod";

import { DeploymentLedger } from "@/components/site/DeploymentLedger";
import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { RouteMap } from "@/components/site/RouteMap";
import { Section } from "@/components/ui/Section";
import type { EnvelopeData } from "@/sections/types";
import type { routeNetworkSchema } from "@/sections/schemas";

/**
 * Where we deploy — docs/03 section 3.1 item 8.
 *
 * Cards rather than the table this used to be: a photograph, then the detail,
 * so each corridor reads as a place instead of a row.
 *
 * The map and the ledger sit above them. Between them the three answer
 * different questions — where, how many, and what — which is what earns this
 * section a full colour band rather than making it a second table.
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
      <div data-reveal>
        <Heading
          id={headingId}
          {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
          {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
          {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
        />
      </div>

      <div className="mt-12 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]" data-reveal>
        <div className="rounded-lg border border-paper/15 bg-paper/5 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-label text-paper/70">Deployment corridors</span>
            <span className="tabular text-code text-paper/70">{data.corridors.length} active</span>
          </div>
          <RouteMap className="mt-3 text-paper" />
        </div>

        <DeploymentLedger />
      </div>

      <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.corridors.map((corridor, index) => (
          <li
            key={corridor.code}
            data-reveal
            style={{ animationDelay: `${Math.min(index, 5) * 40}ms` }}
            className="overflow-hidden rounded-lg border border-paper/15 bg-paper/5"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- plain file
                until the media library lands in Phase 4. */}
            <img
              src={corridor.image}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="h-36 w-full object-cover opacity-80"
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
          </li>
        ))}
      </ul>
    </Section>
  );
}
