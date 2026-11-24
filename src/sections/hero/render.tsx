import type { z } from "zod";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DataBadge } from "@/components/ui/Badge";
import { RouteCode } from "@/components/ui/DataLabel";
import { RouteMap, DESTINATIONS } from "@/components/site/RouteMap";
import type { heroSchema } from "@/sections/schemas";

/**
 * Home hero — an asymmetric split, text left, the route map given half the
 * width (docs/09 section 5, and the unslop layout pass).
 *
 * The map panel is the only dark surface above the fold and the only place
 * colour is used at strength, so it reads as the one bright element while the
 * chrome stays quiet.
 *
 * Nothing here animates in: the headline is the LCP element and must never
 * start at opacity 0 (docs/09 section 8).
 */
export function HeroSection({ data }: { data: z.infer<typeof heroSchema> }) {
  return (
    <section className="border-b border-rule">
      <Container className="grid items-center gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16 lg:py-24">
        <div className="flex flex-col items-start gap-6">
          <RouteCode from={data.eyebrowFrom} to={data.eyebrowTo} />

          <h1 className="max-w-[14ch] text-display-xl text-balance text-ink">{data.title}</h1>

          <p className="max-w-[46ch] text-body-lg text-ink-2">{data.intro}</p>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            {data.ctas.map((cta, index) => (
              <ButtonLink
                key={cta.href}
                href={cta.href}
                variant={cta.style === "primary" ? "primary" : "secondary"}
                size="lg"
                {...(index === 0 ? { icon: "arrowRight" as const } : {})}
              >
                {cta.label}
              </ButtonLink>
            ))}
          </div>

          {data.badges.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-rule pt-5">
              {data.badges.map((badge) => (
                <DataBadge key={badge.label} label={badge.label} value={badge.value} />
              ))}
            </div>
          ) : null}
        </div>

        {/* The moment. Dark panel, thin arcs, real destinations. */}
        <div data-theme="inverse" className="rounded-lg bg-brand-band p-6 sm:p-8">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-label text-paper/70">Deployment corridors</span>
            <span className="tabular text-label text-paper/70">{DESTINATIONS.length} active</span>
          </div>

          <RouteMap className="mt-4 text-paper" />

          <p className="mt-4 border-t border-paper/15 pt-4 text-sm text-paper/70">
            Each corridor is an active licence-to-employer route, not a target list
          </p>
        </div>
      </Container>
    </section>
  );
}
