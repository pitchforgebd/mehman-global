import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { LazyVideo } from "@/sections/video-gallery/LazyVideo";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { revealDelay } from "@/lib/reveal-delay";
import type { EnvelopeData } from "@/sections/types";
import type { videoGallerySchema } from "@/sections/schemas";

/** Videos — docs/03 section 3.1 item 13. Iframes load on click only. */
export function VideoGallerySection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof videoGallerySchema>;
  envelope: EnvelopeData;
  headingId: string;
}) {
  return (
    <Section
      theme={envelope.theme}
      spacing={envelope.spacing}
      labelledBy={headingId}
      {...(envelope.backgroundImage ? { backgroundImage: envelope.backgroundImage } : {})}
    >
      <Reveal>
        <Heading
          id={headingId}
          {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
          {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
          {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
        />
      </Reveal>

      <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {data.videos.map((video, index) => (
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
