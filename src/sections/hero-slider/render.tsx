import type { z } from "zod";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DataBadge } from "@/components/ui/Badge";
import { Carousel } from "@/components/motion/Carousel";
import { RouteCode } from "@/components/ui/DataLabel";
import type { heroSliderSchema } from "@/sections/schemas";

/**
 * Home hero — docs/03 section 3.1 item 1.
 *
 * Two layers, in this order (D-048):
 *
 *  1. the photograph, full bleed, changing with the slide
 *  2. a scrim that darkens **only the column the text sits in**, and the strip
 *     the slider controls sit on
 *
 * The previous version put a flat 80% tint over the whole image, which made
 * every slide read as a plain green panel. Text over a photograph is only as
 * safe as what is behind the glyphs, so the scrim is measured rather than
 * eyeballed: `tests/e2e/hero-contrast.spec.ts` hides the text, screenshots the
 * hero, and checks the lightest pixel under every text box on every slide.
 *
 * Only the first slide carries the `h1`, and it never starts transparent — it
 * is the LCP element (docs/09 section 8). The first image loads eagerly at high
 * priority; the rest are lazy. Autoplay is off under reduced motion and there
 * is a real pause control, which a carousel needs for WCAG 2.2.
 */
export function HeroSliderSection({ data }: { data: z.infer<typeof heroSliderSchema> }) {
  const slides = data.slides.map((slide, index) => (
    <div key={slide.title} className="relative isolate">
      {/* Below md the photograph is a band of its own above the text: a
          phone-width hero carries enough copy to leave the picture no room at
          all, and a scrim heavy enough to keep that text legible hides what is
          underneath it. From md up it becomes the background and the scrim
          takes over. */}
      <div className="h-[34vh] min-h-48 w-full md:absolute md:inset-0 md:-z-20 md:h-full">
        {/* eslint-disable-next-line @next/next/no-img-element -- the variant
            loader and media library arrive in Phase 4; this is a plain file. */}
        <img
          src={slide.image}
          alt=""
          aria-hidden="true"
          loading={index === 0 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "low"}
          className="h-full w-full object-cover"
        />
      </div>
      <div aria-hidden="true" className="absolute inset-0 -z-10 hidden hero-scrim md:block" />

      <Container className="flex flex-col items-start justify-end gap-6 bg-brand-band pt-10 pb-12 md:min-h-[clamp(32rem,72vh,44rem)] md:justify-center md:bg-transparent md:py-24">
        {/* Held to roughly half the width on desktop: the scrim covers the
            text column, and everything past it is the photograph. */}
        <div className="max-w-xl">
          <RouteCode from={slide.routeFrom} to={slide.routeTo} className="text-paper" />

          {index === 0 ? (
            <h1 className="mt-5 text-display-xl text-balance text-paper">{slide.title}</h1>
          ) : (
            <h2 className="mt-5 text-display-xl text-balance text-paper">{slide.title}</h2>
          )}

          <p className="mt-5 text-lg leading-relaxed text-paper">{slide.intro}</p>

          {/* Hidden below md: the sticky bar carries these same two actions
              on every mobile screen, and repeating them here cost the
              photograph the only room it had. */}
          <div className="mt-7 hidden flex-wrap items-center gap-3 md:flex">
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
      <Carousel slides={slides} autoplaySeconds={data.autoplaySeconds} label="Highlights" />
    </section>
  );
}
