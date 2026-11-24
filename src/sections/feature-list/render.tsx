import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { MediaFrame } from "@/components/site/MediaFrame";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { revealDelay } from "@/lib/reveal-delay";
import { iconRegistry, type IconName } from "@/icons/registry";
import type { EnvelopeData } from "@/sections/types";
import type { featureListSchema } from "@/sections/schemas";

/**
 * Why-us as a two-column list rather than another card grid — docs/09
 * section 2 bans identical three-card grids section after section, so the
 * layout changes kind here: hairline rows, icon in a fixed column, labels
 * aligned.
 *
 * The left column carries a photograph under the heading (D-051). It was empty
 * space before, which is what the owner marked in review — a column of text
 * with nothing under it reads as something that failed to load.
 *
 * The chips here are the light variant, not the solid one the service cards
 * use: six solid chips stacked down a list would outweigh the text beside them.
 */
export function FeatureListSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof featureListSchema>;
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
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <Reveal className="flex flex-col gap-8">
          <Heading
            id={headingId}
            {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
            {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
            {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
          />

          {data.media ? (
            <MediaFrame
              brief={data.media.brief}
              ratio={data.media.ratio}
              {...(data.media.src ? { src: data.media.src, alt: data.media.alt ?? "" } : {})}
              className="rounded-lg"
            />
          ) : null}
        </Reveal>

        <ul className="divide-y divide-rule border-t border-rule">
          {data.items.map((item, index) => {
            const iconName = (item.icon in iconRegistry ? item.icon : "check") as IconName;
            return (
              <Reveal as="li" key={item.title} delay={revealDelay(index)} distance={10}>
                <div className="group/row flex gap-4 py-5 transition-colors duration-(--dur-fast)">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand-deep transition-colors duration-(--dur-fast) group-hover/row:bg-brand group-hover/row:text-brand-ink">
                    <Icon name={iconName} size="md" decorative />
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-medium text-ink">{item.title}</h3>
                    <p className="text-sm text-ink-2">{item.text}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
