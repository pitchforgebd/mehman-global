import { ActionLink } from "@/components/site/ActionLink";
import { Carousel } from "@/components/motion/Carousel";
import { Container } from "@/components/ui/Container";
import { DataBadge } from "@/components/ui/Badge";
import { RouteCode } from "@/components/ui/DataLabel";
import type { SectionProps } from "@/sections/render-props";

/**
 * Home hero — docs/03 section 3.1 item 1.
 *
 * On md and up, two layers (D-048):
 *
 *  1. the photograph, full bleed, changing with the slide
 *  2. a scrim that darkens **only the column the text sits in**, and the strip
 *     the slider controls sit on
 *
 * Below md the photograph is a band of its own above a solid text block,
 * because a phone-width hero has no room for both.
 *
 * Only the first slide carries the `h1`, and it never starts transparent — it
 * is the LCP element (docs/09 section 8). Autoplay is off under reduced motion
 * and there is a real pause control, which a carousel needs for WCAG 2.2.
 */
export function HeroSliderSection({ section, ctx }: SectionProps<"hero-slider">) {
  const slides = section.data.slides.map((slide, index) => (
    <div key={slide.title} className="relative isolate">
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

          {/* Hidden below md: the sticky bar carries these same two actions on
              every mobile screen, and repeating them here cost the photograph
              the only room it had. */}
          <div className="mt-7 hidden flex-wrap items-center gap-3 md:flex">
            {slide.ctas.map((cta, ctaIndex) => (
              <ActionLink
                key={cta.label}
                link={cta}
                index={ctx.linkIndex}
                size="lg"
                {...(ctaIndex === 0 ? { icon: "arrowRight" as const } : {})}
              />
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
    <section data-theme="inverse" className="bg-brand-band" id={section.anchor}>
      <Carousel slides={slides} autoplaySeconds={section.data.autoplaySeconds} label="Highlights" />
    </section>
  );
}
