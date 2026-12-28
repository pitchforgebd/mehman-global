import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { MediaImage } from "@/components/site/MediaImage";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { iconRegistry, type IconName } from "@/icons/registry";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Reasons and inclusions — docs/09 section 5, D-167.
 *
 * `checklist` and `two-column` are columns under one heavy rule, each led by
 * its icon: four across and three across. `with-image` puts the same points in
 * a list beside a photograph.
 */
export function FeatureListSection({ section, headingId }: SectionProps<"feature-list">) {
  const { data, variant } = section;
  const count = data.items.length;

  if (variant === "with-image") {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <div
          className={cx(
            "grid items-start gap-[clamp(2rem,5.5vw,5.25rem)]",
            "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
          )}
        >
          <Reveal className="flex flex-col gap-8">
            <Heading id={headingId} {...headingProps(section.heading)} />
            {data.media?.src ? (
              <div className="aspect-5/4 overflow-hidden rounded-sm">
                <MediaImage media={data.media.src} alt={data.media.alt ?? ""} />
              </div>
            ) : null}
          </Reveal>
          <ul className="border-t-2 border-brand-band [[data-theme='inverse']_&]:border-sun">
            {data.items.map((item, index) => (
              <Reveal
                as="li"
                key={item.title}
                delay={revealDelay(index)}
                distance={10}
                className="flex gap-5 border-b border-rule py-6 [[data-theme='inverse']_&]:border-paper/20"
              >
                <Icon name={iconFor(item.icon)} size="xl" decorative className="feature-icon" />
                <Point title={item.title} text={item.text} />
              </Reveal>
            ))}
          </ul>
        </div>
      </Section>
    );
  }

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>
      <ul
        className={cx(
          "mt-[clamp(1.75rem,4vw,3.25rem)] feature-columns",
          count === 5
            ? "lg:grid-cols-5"
            : count === 2
              ? "lg:grid-cols-2"
              : count % 3 === 0
                ? "lg:grid-cols-3"
                : "lg:grid-cols-4",
        )}
      >
        {data.items.map((item, index) => (
          <Reveal as="li" key={item.title} delay={revealDelay(index)} distance={10}>
            <Icon
              name={iconFor(item.icon)}
              size="xl"
              decorative
              className="mb-[1.125rem] feature-icon"
            />
            <Point title={item.title} text={item.text} />
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}

function Point({ title, text }: { title: string; text?: string | undefined }) {
  return (
    <div>
      <h3 className="text-h3">{title}</h3>
      {text ? (
        <p className="mt-2 text-base text-ink-2 [[data-theme='inverse']_&]:text-paper/80">{text}</p>
      ) : null}
    </div>
  );
}

function iconFor(icon: string | undefined): IconName {
  return (icon && icon in iconRegistry ? icon : "check") as IconName;
}
