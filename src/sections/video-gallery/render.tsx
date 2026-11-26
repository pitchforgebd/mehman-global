import { Heading } from "@/components/ui/Heading";
import { LazyVideo } from "@/sections/video-gallery/LazyVideo";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Videos that cost nothing until played — docs/12 section 3.
 *
 * The grid variant runs the first clip full width and the rest beneath it
 * (D-075). Three identically sized players in a row is the shape this page
 * already used for services, corridors and categories; a feature with the
 * others under it says which clip to watch first, and makes the section read
 * as a different thing.
 */
export function VideoGallerySection({ section, headingId }: SectionProps<"video-gallery">) {
  const { data, variant } = section;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ul className={cx("mt-12 grid gap-6", variant === "single" ? "max-w-3xl" : "md:grid-cols-2")}>
        {(variant === "single" ? data.videos.slice(0, 1) : data.videos).map((video, index) => (
          <Reveal
            as="li"
            key={video.title}
            delay={revealDelay(index)}
            className={cx(variant !== "single" && index === 0 && "md:col-span-2")}
          >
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
