import type { z } from "zod";

import { ButtonLink } from "@/components/ui/Button";
import { DataBadge } from "@/components/ui/Badge";
import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { MediaFrame } from "@/components/site/MediaFrame";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import type { EnvelopeData } from "@/sections/types";
import type { richSplitSchema } from "@/sections/schemas";

/**
 * Text and image split — docs/03 section 3.1 items 3 and 4.
 *
 * `mediaSide` alternates between consecutive instances so two splits in a row
 * do not read as the same block twice.
 *
 * The trade-test record panel that used to take the media slot here is gone
 * (D-052). The owner asked for a photograph, and the claim it was making is
 * carried by the caption strip across the foot of the image instead.
 */
export function RichSplitSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof richSplitSchema>;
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
      <Reveal className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className={cx("flex flex-col gap-6", data.mediaSide === "left" && "lg:order-2")}>
          <Heading
            id={headingId}
            {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
            {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
          />

          <div className="flex flex-col gap-4">
            {data.body.map((paragraph) => (
              <p key={paragraph.slice(0, 32)} className="measure text-ink-2">
                {paragraph}
              </p>
            ))}
          </div>

          {data.bullets.length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {data.bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5 text-sm text-ink">
                  <Icon name="check" size="sm" decorative className="mt-0.5 text-brand" />
                  {bullet}
                </li>
              ))}
            </ul>
          ) : null}

          {data.badges.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {data.badges.map((badge) => (
                <DataBadge key={badge.label} label={badge.label} value={badge.value} />
              ))}
            </div>
          ) : null}

          {data.cta ? (
            <div className="mt-2">
              <ButtonLink href={data.cta.href} icon="arrowRight">
                {data.cta.label}
              </ButtonLink>
            </div>
          ) : null}
        </div>

        <div className={cx("relative", data.mediaSide === "left" && "lg:order-1")}>
          <MediaFrame
            brief={data.media.brief}
            ratio={data.media.ratio}
            {...(data.media.src ? { src: data.media.src, alt: data.media.alt ?? "" } : {})}
            className="rounded-lg"
          />

          {data.media.caption ? (
            <p
              data-theme="inverse"
              className="absolute inset-x-0 bottom-0 flex items-center gap-2 rounded-b-lg bg-brand-band/92 px-4 py-3 text-label text-paper"
            >
              <Icon name="check" size="sm" decorative className="text-brand-on-band" />
              {data.media.caption}
            </p>
          ) : null}
        </div>
      </Reveal>
    </Section>
  );
}
