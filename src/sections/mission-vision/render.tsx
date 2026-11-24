import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { iconRegistry, type IconName } from "@/icons/registry";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Mission and vision — docs/03 section 3.2 item 7.
 *
 * Two panels rather than two more cards, and the values under them as a quiet
 * row: the point of this section is the two statements, so nothing else is
 * allowed to compete with them.
 */
export function MissionVisionSection({ section, headingId }: SectionProps<"mission-vision">) {
  const { data } = section;
  const inverse = section.theme === "inverse";

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <div className="mt-12 grid gap-5 md:grid-cols-2">
        {[data.mission, data.vision].map((panel, index) => (
          <Reveal
            key={panel.title}
            delay={revealDelay(index)}
            className={cx(
              "flex flex-col gap-4 rounded-lg border p-8",
              inverse ? "border-paper/15 bg-ink/15" : "border-rule bg-paper shadow-(--shadow-card)",
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                "tabular text-code",
                inverse ? "text-brand-on-band" : "text-brand-deep",
              )}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className={cx("text-h3", inverse ? "text-paper" : "text-ink")}>{panel.title}</h3>
            <p className={cx("measure", inverse ? "text-paper/80" : "text-ink-2")}>{panel.body}</p>
          </Reveal>
        ))}
      </div>

      {data.values.length > 0 ? (
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.values.map((value, index) => {
            const iconName = (
              value.icon && value.icon in iconRegistry ? value.icon : "check"
            ) as IconName;
            return (
              <Reveal as="li" key={value.title} delay={revealDelay(index)} distance={10}>
                <div className="flex gap-3">
                  <Icon
                    name={iconName}
                    size="md"
                    decorative
                    className={cx(
                      "mt-0.5 shrink-0",
                      inverse ? "text-brand-on-band" : "text-brand-deep",
                    )}
                  />
                  <div className="flex flex-col gap-1">
                    <h4 className={cx("font-medium", inverse ? "text-paper" : "text-ink")}>
                      {value.title}
                    </h4>
                    {value.text ? (
                      <p className={cx("text-sm", inverse ? "text-paper/80" : "text-ink-2")}>
                        {value.text}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </ul>
      ) : null}
    </Section>
  );
}
