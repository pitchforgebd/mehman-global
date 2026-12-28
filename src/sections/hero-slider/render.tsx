import { ActionLink } from "@/components/site/ActionLink";
import { Carousel } from "@/components/motion/Carousel";
import { Container } from "@/components/ui/Container";
import type { SectionProps } from "@/sections/render-props";
import { mediaImgProps } from "@/lib/media-url";
import { canResolve } from "@/sections/link";

/**
 * Home hero — docs/03 section 3.1 item 1, D-167.
 *
 * From `lg` the photograph fills the slider and the words sit in a column on
 * the left, over a shade that clears by the middle. On a phone the photograph
 * takes the top and fades into petrol, and the words start on the petrol.
 *
 * Only the first slide carries the `h1`, and it never starts transparent: it is
 * the LCP element (docs/09 section 8). Autoplay is off under reduced motion and
 * there is a real pause control, which a carousel needs for WCAG 2.2.
 */
export function HeroSliderSection({ section, ctx }: SectionProps<"hero-slider">) {
  // The Hero slides screen takes over from the slides typed into the page as
  // soon as it has one (D-168).
  const kept = ctx.managed.heroSlides;
  const source =
    kept.length > 0
      ? kept.map((slide) => ({
          title: slide.title,
          intro: slide.text,
          image: slide.image,
          alt: slide.imageAlt,
          ctas: slide.buttons.filter((button) => canResolve(button, ctx.linkIndex)),
        }))
      : section.data.slides.map((slide) => ({ ...slide, alt: "" }));

  const slides = source.map((slide, index) => {
    const Title = index === 0 ? "h1" : "h2";
    return (
      <div
        key={`${index}-${slide.title}`}
        className="relative isolate flex min-h-[min(43.75rem,88vh)] flex-col justify-end overflow-hidden lg:min-h-[min(45rem,82vh)] lg:justify-center"
      >
        <div className="absolute inset-x-0 top-0 -z-20 h-[26.875rem] lg:h-full">
          {/* eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose */}
          <img
            {...mediaImgProps(slide.image)}
            sizes="100vw"
            alt={slide.alt}
            loading={index === 0 ? "eager" : "lazy"}
            fetchPriority={index === 0 ? "high" : "low"}
            className="h-full w-full object-cover object-[68%_30%]"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-[27rem] hero-scrim lg:h-full"
        />

        {/* The foot padding clears the slider's controls, which the carousel
            pins to the bottom edge of this same box. */}
        <Container className="pt-[16.875rem] pb-28 lg:pt-16 lg:pb-32">
          <div className="lg:max-w-[39rem]">
            <Title className="text-display-xl text-balance text-paper">{slide.title}</Title>
            <p className="mt-[1.375rem] max-w-[34rem] text-[1.22rem] text-paper/95">
              {slide.intro}
            </p>
            <div className="mt-[1.875rem] flex flex-wrap gap-3">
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
          </div>
        </Container>
      </div>
    );
  });

  return (
    <section data-hero data-theme="inverse" className="bg-brand-band" id={section.anchor}>
      <Carousel slides={slides} autoplaySeconds={section.data.autoplaySeconds} label="Highlights" />
    </section>
  );
}
