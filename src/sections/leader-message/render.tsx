import { Heading } from "@/components/ui/Heading";
import { MediaImage } from "@/components/site/MediaImage";
import { Reveal } from "@/components/motion/Reveal";
import { RichText } from "@/components/site/RichText";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * A signed message from the managing director — docs/03 section 3.2 item 8.
 *
 * The portrait and the name are shown once they are real. Until then the
 * message stands on its own under the sign-off, because a frame that says
 * "photo required" tells a visitor the page is unfinished (D-167).
 */
export function LeaderMessageSection({ section, headingId }: SectionProps<"leader-message">) {
  const { data } = section;
  const named = !/to be confirmed/i.test(data.name);
  const photo = data.media.src;

  const heading = <Heading id={headingId} {...headingProps(section.heading)} />;
  const attribution = (
    <p className="font-[650] text-brand-band [[data-theme='inverse']_&]:text-paper">
      {named ? (
        <span className="block">
          {/* A signoff that already names the title ("Managing Director, …")
              would say it twice under the name. */}
          {data.signoff?.includes(data.title) ? data.name : `${data.name}, ${data.title}`}
        </span>
      ) : null}
      {data.signoff ? <span className="block">{data.signoff}</span> : named ? null : data.title}
    </p>
  );

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal
        className={cx(
          "grid items-start gap-[clamp(1.75rem,5vw,4.5rem)]",
          "lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]",
        )}
      >
        {photo ? (
          <div className="aspect-4/5 max-h-[32rem] w-full overflow-hidden rounded-sm">
            <MediaImage media={photo} alt={data.media.alt ?? data.name} />
          </div>
        ) : (
          heading
        )}
        <div className="flex flex-col gap-6">
          {photo ? heading : null}
          <RichText doc={data.message} className="text-[1.18rem]" />
          {attribution}
        </div>
      </Reveal>
    </Section>
  );
}
