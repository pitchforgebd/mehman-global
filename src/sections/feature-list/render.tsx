import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { MediaFrame } from "@/components/site/MediaFrame";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { iconRegistry, type IconName } from "@/icons/registry";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Reasons as hairline rows rather than another card grid — docs/09 section 2
 * bans identical three-card grids section after section, so the layout changes
 * kind here.
 *
 * `with-image` fills the left column with a photograph under the heading: that
 * column was empty before, which reads as something that failed to load.
 */
export function FeatureListSection({ section, headingId }: SectionProps<"feature-list">) {
  const { data, variant } = section;
  const twoColumn = variant === "two-column";

  const list = (
    <ul
      className={cx(
        "divide-y divide-rule border-t border-rule",
        "[[data-theme='inverse']_&]:divide-paper/15 [[data-theme='inverse']_&]:border-paper/15",
        twoColumn && "md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0 md:border-t-0",
      )}
    >
      {data.items.map((item, index) => {
        const iconName = (item.icon && item.icon in iconRegistry ? item.icon : "check") as IconName;
        return (
          <Reveal as="li" key={item.title} delay={revealDelay(index)} distance={10}>
            <div
              className={cx(
                "group/row flex gap-4 py-5",
                twoColumn &&
                  "md:border-t md:border-rule md:[[data-theme='inverse']_&]:border-paper/15",
              )}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand-deep transition-colors duration-(--dur-fast) group-hover/row:bg-brand group-hover/row:text-brand-ink [[data-theme='inverse']_&]:bg-paper/10 [[data-theme='inverse']_&]:text-brand-on-band">
                <Icon name={iconName} size="md" decorative />
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-medium text-ink [[data-theme='inverse']_&]:text-paper">
                  {item.title}
                </h3>
                {item.text ? (
                  <p className="text-sm text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
                    {item.text}
                  </p>
                ) : null}
              </div>
            </div>
          </Reveal>
        );
      })}
    </ul>
  );

  if (variant === "with-image") {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <Reveal className="flex flex-col gap-8">
            <Heading id={headingId} {...headingProps(section.heading)} />
            {data.media ? (
              <MediaFrame
                brief={data.media.brief}
                ratio={data.media.ratio}
                {...(data.media.src ? { src: data.media.src, alt: data.media.alt ?? "" } : {})}
                className="rounded-lg"
              />
            ) : null}
          </Reveal>
          {list}
        </div>
      </Section>
    );
  }

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>
      <div className="mt-10">{list}</div>
    </Section>
  );
}
