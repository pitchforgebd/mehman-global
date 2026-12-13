import { ActionLink } from "@/components/site/ActionLink";
import { Carousel } from "@/components/motion/Carousel";
import { Container } from "@/components/ui/Container";
import { DataBadge } from "@/components/ui/Badge";
import { ParallaxFrame } from "@/components/motion/ParallaxLayer";
import { RouteCode } from "@/components/ui/DataLabel";
import type { SectionProps } from "@/sections/render-props";
import { mediaImgProps } from "@/lib/media-url";

/**
 * Home hero — docs/03 section 3.1 item 1.
 *
 * **One layout at every width** (D-071). It used to be two: a photo band above
 * a solid green text block below `md`, and a full-bleed photograph with a
 * scrim column above it. The switch happened in a single step at 768px, where
 * the text column was still 576px wide and the photograph had perhaps a
 * hundred pixels left — which is the "responsive na" in the owner's review.
 *
 * Now the photograph is full bleed from 360px up and the scrim adapts: on a
 * phone it darkens the foot, so the picture holds the top of the screen and
 * the words sit on the dark; from `lg` it becomes a column on the left and the
 * photograph opens to the right. The text block is the same block throughout,
 * so there is one thing to read and one thing to keep legible.
 *
 * The CTAs are in the hero at every width now. They were hidden below `md` on
 * the grounds that the sticky bar carries them, which took the page's primary
 * action off its first screen.
 *
 * `data-hero` is what tells the header to float over this photograph rather
 * than sit above it (D-079). The decision is made in CSS by the document, not
 * by the header guessing from the pathname.
 *
 * Only the first slide carries the `h1`, and it never starts transparent — it
 * is the LCP element (docs/09 section 8). The photograph drifts on scroll
 * through `ParallaxFrame`, which is transform-only and does nothing under
 * reduced motion. Autoplay is off under reduced motion and there is a real
 * pause control, which a carousel needs for WCAG 2.2.
 */
export function HeroSliderSection({ section, ctx }: SectionProps<"hero-slider">) {
  const slides = section.data.slides.map((slide, index) => (
    <div
      key={slide.title}
      // `justify-end` at every width, never centred. The slides share one grid
      // cell so the hero is as tall as the longest of them (D-069); centring a
      // shorter slide inside that cell left a void above and below it, which
      // is the "glitch" the owner saw on slide two. Anchored to the foot, every
      // slide's copy sits on the same line and a shorter one simply shows more
      // of the photograph.
      className="relative isolate flex min-h-[32rem] flex-col justify-end overflow-hidden sm:min-h-[36rem] lg:min-h-[clamp(34rem,80vh,46rem)]"
    >
      <ParallaxFrame className="absolute inset-0 -z-20" distance={5}>
        {/* eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose */}
        <img
          {...mediaImgProps(slide.image)}
          sizes="100vw"
          alt=""
          aria-hidden="true"
          loading={index === 0 ? "eager" : "lazy"}
          fetchPriority={index === 0 ? "high" : "low"}
          className="h-full w-full object-cover"
        />
      </ParallaxFrame>

      <div aria-hidden="true" className="absolute inset-0 -z-10 hero-scrim" />

      {/* The foot padding clears the slider's index and controls, which the
          carousel pins to the bottom edge of this same box. */}
      {/* The top padding carries the floating header's height (globals.css), so
          the copy is centred in the space below the bar rather than behind
          it. The foot padding clears the slider's index and controls, which
          the carousel pins to the bottom edge of this same box. */}
      <Container className="flex flex-col items-start gap-6 pt-28 pb-24 sm:pt-32 lg:pt-[calc(4rem+var(--header-float-h))] lg:pb-44">
        <div className="max-w-[34rem] lg:max-w-xl">
          <RouteCode from={slide.routeFrom} to={slide.routeTo} className="text-paper" />

          {index === 0 ? (
            <h1 className="mt-5 text-display-xl text-balance text-paper">{slide.title}</h1>
          ) : (
            <h2 className="mt-5 text-display-xl text-balance text-paper">{slide.title}</h2>
          )}

          <p className="mt-5 max-w-[46ch] text-body-lg text-paper">{slide.intro}</p>

          {/* Stacked and equal width on a phone, inline from `sm`. Two pills
              of different widths under one another read as an accident. */}
          <div className="mt-8 flex flex-col gap-3 *:w-full sm:flex-row sm:flex-wrap sm:items-center sm:*:w-auto">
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
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-paper/25 pt-5">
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
    <section data-hero data-theme="inverse" className="bg-brand-band" id={section.anchor}>
      <Carousel slides={slides} autoplaySeconds={section.data.autoplaySeconds} label="Highlights" />
    </section>
  );
}
