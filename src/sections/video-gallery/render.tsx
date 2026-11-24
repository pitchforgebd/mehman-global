import { Heading } from "@/components/ui/Heading";
import { LazyVideo } from "@/sections/video-gallery/LazyVideo";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/** Videos that cost nothing until played — docs/12 section 3. */
export function VideoGallerySection({ section, headingId }: SectionProps<"video-gallery">) {
  const { data, variant } = section;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ul
        className={cx(
          "mt-12 grid gap-6",
          variant === "single" ? "max-w-3xl" : "md:grid-cols-2 lg:grid-cols-3",
        )}
      >
        {(variant === "single" ? data.videos.slice(0, 1) : data.videos).map((video, index) => (
          <Reveal as="li" key={video.title} delay={revealDelay(index)}>
            <LazyVideo
              youtubeId={video.youtubeId}
              title={video.title}
              poster={video.poster}
              available={video.available}
              {...(video.duration ? { duration: video.duration } : {})}
            />
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
