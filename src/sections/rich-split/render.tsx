import { ActionLink } from "@/components/site/ActionLink";
import { DataBadge } from "@/components/ui/Badge";
import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { MediaFrame } from "@/components/site/MediaFrame";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * Text beside a photograph — docs/03 section 3.1 items 3 and 4.
 *
 * The variant alternates which side the image takes, so two splits in a row do
 * not read as the same block twice. `text-only` drops the image for a page
 * that needs the prose without a picture.
 *
 * The trade-test record panel that used to take the media slot is gone
 * (D-052): the claim it made is carried by the caption strip on the image.
 */
export function RichSplitSection({ section, ctx, headingId }: SectionProps<"rich-split">) {
  const { data, variant } = section;
  const textOnly = variant === "text-only";
  const mediaLeft = variant === "image-left";

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal className={cx("grid items-center gap-10 lg:gap-16", !textOnly && "lg:grid-cols-2")}>
        <div className={cx("flex flex-col gap-6", mediaLeft && "lg:order-2")}>
          <Heading id={headingId} {...headingProps(section.heading)} />

          <div className="flex flex-col gap-4">
            {data.body.map((paragraph) => (
              <p
                key={paragraph.slice(0, 32)}
                className="measure text-ink-2 [[data-theme='inverse']_&]:text-paper/80"
              >
                {paragraph}
              </p>
            ))}
          </div>

          {data.bullets.length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {data.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 text-sm text-ink [[data-theme='inverse']_&]:text-paper"
                >
                  <Icon
                    name="check"
                    size="sm"
                    decorative
                    className="mt-0.5 text-brand [[data-theme='inverse']_&]:text-brand-on-band"
                  />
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
              <ActionLink link={data.cta} index={ctx.linkIndex} icon="arrowRight" />
            </div>
          ) : null}
        </div>

        {textOnly ? null : (
          <div className={cx("relative", mediaLeft && "lg:order-1")}>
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
        )}
      </Reveal>
    </Section>
  );
}
