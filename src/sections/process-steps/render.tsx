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
 * Deployment steps — docs/09 section 5, rebuilt in D-075 and restyled in D-078.
 *
 * Two shapes. `cards` is the owner's reference design: a card with a solid
 * brand `Step 01` tag sitting **across its top edge**, which is the overlap
 * device the whole reference is built from. The reference puts a photograph
 * behind each step; six more photographs on the slowest page in the site is a
 * trade worth refusing, and the tag is the part that does the work.
 *
 * `vertical` is the line — one rule running through every step, for a narrow
 * column on an interior page where six cards would be six boxes.
 *
 * An ordered list, because the order is the meaning. The rule, the tag and the
 * markers are decorative; the numbers inside them are read out.
 */
export function ProcessStepsSection({ section, headingId }: SectionProps<"process-steps">) {
  const { data, variant } = section;
  const inverse = section.theme === "inverse";

  if (variant === "vertical") {
    const line = inverse ? "border-paper/30" : "border-rule";
    const marker = inverse ? "border-brand-on-band bg-brand-band" : "border-brand bg-paper";

    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <Reveal>
          <Heading id={headingId} {...headingProps(section.heading)} />
        </Reveal>

        <ol className="mt-12 grid max-w-3xl gap-y-10">
          {data.steps.map((step, index) => {
            const iconName = (
              step.icon && step.icon in iconRegistry ? step.icon : "check"
            ) as IconName;

            return (
              <Reveal as="li" key={step.title} delay={revealDelay(index)} distance={10}>
                <div className="flex gap-5">
                  <div
                    aria-hidden="true"
                    className="flex w-10 shrink-0 flex-col items-center gap-3 pt-1"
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
                    <span className={cx("w-px flex-1 border-l border-dashed", line)} />
                  </div>

                  <div className="flex flex-col gap-2 pb-2">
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

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      {/* `pt-5` on the list leaves room for the tag that hangs above each card,
          so the overlap costs no absolute positioning and cannot collide with
          the heading above it. */}
      <ol className="mt-12 grid gap-x-6 gap-y-8 pt-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.steps.map((step, index) => {
          const iconName = (
            step.icon && step.icon in iconRegistry ? step.icon : "check"
          ) as IconName;

          return (
            <Reveal as="li" key={step.title} delay={revealDelay(index)} distance={10}>
              <div
                className={cx(
                  "relative flex h-full flex-col gap-3 rounded-lg border p-6 pt-8 md:p-7 md:pt-9",
                  inverse
                    ? "border-paper/15 bg-ink/15"
                    : "border-rule bg-paper shadow-(--shadow-card)",
                )}
              >
                <span className="absolute -top-4 left-6 inline-flex items-center gap-2 rounded-md bg-brand px-3 py-2 text-code text-brand-ink">
                  <Icon name={iconName} size="sm" decorative />
                  Step {String(index + 1).padStart(2, "0")}
                </span>

                <h3 className={cx("text-h3", inverse ? "text-paper" : "text-ink")}>{step.title}</h3>
                <p className={cx("text-sm", inverse ? "text-paper/80" : "text-ink-2")}>
                  {step.text}
                </p>
              </div>
            </Reveal>
          );
        })}
      </ol>
    </Section>
  );
}
