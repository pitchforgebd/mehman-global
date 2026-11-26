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
 * Deployment steps on a line — docs/09 section 5, rebuilt in D-075.
 *
 * It was a grid of bordered cards, which is the same object the card grid
 * renders and the reason three sections of this page looked like one section
 * repeated. A process is a sequence, so it is drawn as one: a single rule
 * running through every step, with each step's marker sitting on it.
 *
 * The rule is horizontal from `md` and vertical below, because six stubs side
 * by side on a phone is six stubs one above the other anyway — this way the
 * line survives the stacking instead of disappearing.
 *
 * An ordered list, because the order is the meaning. The rule and the markers
 * are decorative and hidden from assistive technology; the numbers carry it.
 */
export function ProcessStepsSection({ section, headingId }: SectionProps<"process-steps">) {
  const { data, variant } = section;
  const inverse = section.theme === "inverse";
  const line = inverse ? "border-paper/30" : "border-rule";
  const marker = inverse ? "border-brand-on-band bg-brand-band" : "border-brand bg-paper";

  // `vertical` is the variant for a narrow column on an interior page; the
  // default keeps the horizontal line wherever there is room for it.
  const horizontal = variant !== "vertical";

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ol
        className={cx(
          "mt-12 grid gap-x-6 gap-y-10",
          horizontal ? "sm:grid-cols-2 lg:grid-cols-3" : "max-w-3xl",
        )}
      >
        {data.steps.map((step, index) => {
          const iconName = (
            step.icon && step.icon in iconRegistry ? step.icon : "check"
          ) as IconName;

          return (
            <Reveal as="li" key={step.title} delay={revealDelay(index)} distance={10}>
              <div className={cx("flex gap-5", horizontal && "flex-col gap-0")}>
                {/* The rule and the marker on it. In the horizontal layout the
                    rule runs across the top of the row; stacked, it runs down
                    the left and the content sits beside it. */}
                <div
                  aria-hidden="true"
                  className={cx(
                    "flex shrink-0 items-center",
                    horizontal ? "w-full gap-4" : "w-10 flex-col gap-3 pt-1",
                  )}
                >
                  <span
                    className={cx(
                      "flex size-10 shrink-0 items-center justify-center rounded-full border",
                      marker,
                      inverse ? "text-brand-on-band" : "text-brand-deep",
                    )}
                  >
                    <Icon name={iconName} size="sm" decorative />
                  </span>
                  <span
                    className={cx(
                      horizontal ? "h-px flex-1 border-t" : "w-px flex-1 border-l",
                      "border-dashed",
                      line,
                    )}
                  />
                </div>

                <div className={cx("flex flex-col gap-2", horizontal && "pt-6")}>
                  <span
                    className={cx(
                      "tabular text-code",
                      inverse ? "text-brand-on-band" : "text-ink-3",
                    )}
                  >
                    Step {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className={cx("text-h3", inverse ? "text-paper" : "text-ink")}>
                    {step.title}
                  </h3>
                  <p className={cx("text-sm", inverse ? "text-paper/80" : "text-ink-2")}>
                    {step.text}
                  </p>
                </div>
              </div>
            </Reveal>
          );
        })}
      </ol>
    </Section>
  );
}
