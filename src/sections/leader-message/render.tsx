import { Heading } from "@/components/ui/Heading";
import { MediaFrame } from "@/components/site/MediaFrame";
import { Reveal } from "@/components/motion/Reveal";
import { RichText } from "@/components/site/RichText";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * A signed message from the managing director — docs/03 section 3.2 item 8.
 *
 * A `<figure>` with the portrait and the attribution, so the message is
 * attached to the person who signed it rather than floating beside a photo.
 */
export function LeaderMessageSection({ section, headingId }: SectionProps<"leader-message">) {
  const { data } = section;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <Reveal className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1.4fr)] lg:gap-16">
        <figure className="flex flex-col gap-4">
          <MediaFrame
            brief={data.media.brief}
            ratio={data.media.ratio}
            {...(data.media.src ? { src: data.media.src, alt: data.media.alt ?? "" } : {})}
            className="rounded-lg"
          />
          <figcaption className="flex flex-col gap-0.5">
            <span className="font-medium text-ink [[data-theme='inverse']_&]:text-paper">
              {data.name}
            </span>
            <span className="text-label text-ink-3 [[data-theme='inverse']_&]:text-paper/70">
              {data.title}
            </span>
          </figcaption>
        </figure>

        <div className="flex flex-col gap-6">
          <RichText doc={data.message} />
          {data.signoff ? (
            <p className="text-label text-ink-3 [[data-theme='inverse']_&]:text-paper/70">
              {data.signoff}
            </p>
          ) : null}
        </div>
      </Reveal>
    </Section>
  );
}
