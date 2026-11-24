import type { z } from "zod";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DataBadge } from "@/components/ui/Badge";
import { HeroSlider } from "@/components/motion/HeroSlider";
import { RouteCode } from "@/components/ui/DataLabel";
import type { heroSliderSchema } from "@/sections/schemas";

/**
 * Home hero — docs/03 section 3.1 item 1.
 *
 * Each slide is a full-bleed photograph that changes with the slide, under a
 * solid deep-green tint. The tint is the point: white text straight onto a
 * photograph has unpredictable contrast that no automated check can measure,
 * whereas a flat layer at a known opacity gives a floor that can be computed.
 * It is a solid tint, never a gradient.
 *
 * Only the first slide carries the `h1`, and it never starts transparent —
 * it is the LCP element (docs/09 section 8). The first image loads eagerly at
 * high priority; the rest are lazy. Autoplay is off under reduced motion and
 * there is a real pause control, which a carousel needs for WCAG 2.2.
 */
export function HeroSliderSection({ data }: { data: z.infer<typeof heroSliderSchema> }) {
  const slides = data.slides.map((slide, index) => (
    <div key={slide.title} className="relative isolate">
      {/* eslint-disable-next-line @next/next/no-img-element -- the variant
          loader and media library arrive in Phase 4; this is a plain file. */}
      <img
        src={slide.image}
        alt=""
        aria-hidden="true"
        loading={index === 0 ? "eager" : "lazy"}
        fetchPriority={index === 0 ? "high" : "low"}
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-brand-band/80" />

      <Container className="flex min-h-[clamp(32rem,70vh,42rem)] flex-col items-start justify-center gap-6 py-20">
        <div className="max-w-3xl">
          <RouteCode from={slide.routeFrom} to={slide.routeTo} className="text-paper/85" />

          {index === 0 ? (
            <h1 className="mt-5 max-w-[16ch] text-display-xl text-balance text-paper">
              {slide.title}
            </h1>
          ) : (
            <h2 className="mt-5 max-w-[16ch] text-display-xl text-balance text-paper">
              {slide.title}
            </h2>
          )}

          <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-paper/85">{slide.intro}</p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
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
            <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-paper/25 pt-5">
              {slide.badges.map((badge) => (
                <DataBadge key={badge.label} label={badge.label} value={badge.value} />
              ))}
            </div>
          ) : null}
        </div>
      </Container>
    </div>
  ));

  return (
    <section data-theme="inverse" className="bg-brand-band">
      <HeroSlider slides={slides} autoplaySeconds={data.autoplaySeconds} />
    </section>
  );
}
