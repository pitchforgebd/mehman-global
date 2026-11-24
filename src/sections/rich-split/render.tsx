import type { z } from "zod";

import { ButtonLink } from "@/components/ui/Button";
import { DataBadge } from "@/components/ui/Badge";
import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { MediaFrame } from "@/components/site/MediaFrame";
import { TradeTestRecord } from "@/components/site/TradeTestRecord";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import type { EnvelopeData } from "@/sections/types";
import type { richSplitSchema } from "@/sections/schemas";

/**
 * Text and image split — docs/03 section 3.1 items 3 and 4.
 *
 * `mediaSide` alternates between consecutive instances so two splits in a row
 * do not read as the same block twice.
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
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16" data-reveal>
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

        {data.visual === "record" ? (
          /* The record is already a dark panel, so it sits on the band tone
             rather than in a frame. */
          <div
            data-theme="inverse"
            className={cx(
              "rounded-lg bg-brand-band p-5 sm:p-6",
              data.mediaSide === "left" && "lg:order-1",
            )}
          >
            <TradeTestRecord className="border-0 bg-transparent p-0" />
          </div>
        ) : (
          <MediaFrame
            brief={data.media.brief}
            ratio={data.media.ratio}
            {...(data.media.src ? { src: data.media.src, alt: data.media.alt ?? "" } : {})}
            className={cx("rounded-lg", data.mediaSide === "left" && "lg:order-1")}
          />
        )}
      </div>
    </Section>
  );
}
