import { Heading } from "@/components/ui/Heading";
import { LazyVideo } from "@/sections/video-gallery/LazyVideo";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { TrackCarousel } from "@/components/motion/TrackCarousel";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * Videos that cost nothing until played — docs/12 section 3.
 *
 * `grid` is a **track that scrolls** (D-089), two posters at a time, on the
 * same component the testimonials use: native scrolling with snap points, so
 * it works with no JavaScript, a phone gets real momentum scrolling, and the
 * browser keeps a focused card in view by itself. Script only adds the arrows
 * and the progress line.
 *
 * Two at a time rather than three. A video poster at a third of the container
 * is a thumbnail, and the point of the section is to show the work.
 *
 * `single` stays a single player for a page with one clip to make.
 */
type Clip = {
  youtubeId: string;
  title: string;
  poster?: string | undefined;
  duration?: string | undefined;
  available: boolean;
};

export function VideoGallerySection({ section, ctx, headingId }: SectionProps<"video-gallery">) {
  const { data, variant } = section;

  // `dashboard` reads the Videos screen; a video added there is playable from
  // the start, so `available` is always true for it.
  const videos: Clip[] =
    data.source === "dashboard"
      ? ctx.managed.videos.map((video) => ({
          youtubeId: video.youtubeId,
          title: video.title,
          poster: video.poster,
          duration: video.duration,
          available: true,
        }))
      : data.videos;

  if (videos.length === 0) return null;

  const player = (video: Clip, index: number) => (
    <LazyVideo
      key={video.youtubeId + index}
      index={index}
      youtubeId={video.youtubeId}
      title={video.title}
      {...(video.poster ? { poster: video.poster } : {})}
      available={video.available}
      {...(video.duration ? { duration: video.duration } : {})}
    />
  );

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      {variant === "single" ? (
        <div className="mt-12 max-w-3xl">{videos.slice(0, 1).map(player)}</div>
      ) : (
        <TrackCarousel
          className="mt-12"
          label={section.heading?.title ?? "Videos"}
          perView={2}
          items={videos.map(player)}
        />
      )}
    </Section>
  );
}
