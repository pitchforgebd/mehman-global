import type { z } from "zod";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DataBadge } from "@/components/ui/Badge";
import { DeploymentLedger } from "@/components/site/DeploymentLedger";
import { HeroSlider } from "@/components/motion/HeroSlider";
import { RouteCode } from "@/components/ui/DataLabel";
import { RouteMap } from "@/components/site/RouteMap";
import { TradeTestRecord } from "@/components/site/TradeTestRecord";
import type { heroSliderSchema } from "@/sections/schemas";

/**
 * Home hero — docs/03 section 3.1 item 1.
 *
 * Three slides on the deep green band, each an asymmetric split: headline and
 * actions on the left, a visual on the right that carries a real idea rather
 * than decoration — the corridors, a trade test record, the deployment ledger.
 *
 * The first slide is always in the DOM and never starts transparent, because
 * its headline is the LCP element (docs/09 section 8). Autoplay is disabled
 * under reduced motion and there is a real pause control, which a carousel
 * needs to pass WCAG 2.2.
 */
const VISUALS = {
  "route-map": RouteMap,
  "trade-test": TradeTestRecord,
  ledger: DeploymentLedger,
} as const;

export function HeroSliderSection({ data }: { data: z.infer<typeof heroSliderSchema> }) {
  const slides = data.slides.map((slide, index) => {
    const Visual = VISUALS[slide.visual];

    return (
      <Container
        key={slide.title}
        className="grid items-center gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-20"
      >
        <div className="flex flex-col items-start gap-6">
          <RouteCode from={slide.routeFrom} to={slide.routeTo} className="text-paper/70" />

          {/* One h1 per page (docs/08 section A1): the first slide owns it and
              the rest are h2, so the outline stays correct whichever is shown. */}
          {index === 0 ? (
            <h1 className="max-w-[15ch] text-display-xl text-balance text-paper">{slide.title}</h1>
          ) : (
            <h2 className="max-w-[15ch] text-display-xl text-balance text-paper">{slide.title}</h2>
          )}

          <p className="max-w-[46ch] text-lg leading-relaxed text-paper/75">{slide.intro}</p>

          <div className="mt-1 flex flex-wrap items-center gap-3">
            {slide.ctas.map((cta, ctaIndex) => (
              <ButtonLink
                key={cta.href}
                href={cta.href}
                variant={cta.style === "primary" ? "primary" : "secondary"}
                size="lg"
                {...(ctaIndex === 0 ? { icon: "arrowRight" as const } : {})}
              >
                {cta.label}
              </ButtonLink>
            ))}
          </div>

          {slide.badges.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-paper/15 pt-5">
              {slide.badges.map((badge) => (
                <DataBadge key={badge.label} label={badge.label} value={badge.value} />
              ))}
            </div>
          ) : null}
        </div>

        <div className="w-full">
          {slide.visual === "route-map" ? (
            <div className="rounded-lg border border-paper/15 bg-paper/5 p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-label text-paper/70">Deployment corridors</span>
                <span className="tabular text-label text-paper/70">6 active</span>
              </div>
              <RouteMap className="mt-3 text-paper" />
            </div>
          ) : (
            <Visual />
          )}
        </div>
      </Container>
    );
  });

  return (
    <section data-theme="inverse" className="bg-brand-band">
      <HeroSlider slides={slides} autoplaySeconds={data.autoplaySeconds} />
    </section>
  );
}
