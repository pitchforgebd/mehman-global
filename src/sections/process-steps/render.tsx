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
 * Deployment steps as numbered stubs on a dashed rule — docs/09 section 5.
 *
 * An ordered list, because the order is the meaning. The dashed connector is
 * decorative and hidden from assistive technology; the numbers carry it.
 */
export function ProcessStepsSection({ section, headingId }: SectionProps<"process-steps">) {
  const { data, variant } = section;
  const vertical = variant === "vertical";
  const inverse = section.theme === "inverse";

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ol
        className={cx("mt-12 grid gap-5", vertical ? "max-w-3xl" : "sm:grid-cols-2 lg:grid-cols-3")}
      >
        {data.steps.map((step, index) => {
          const iconName = (
            step.icon && step.icon in iconRegistry ? step.icon : "check"
          ) as IconName;
          return (
            <Reveal
              as="li"
              key={step.title}
              delay={revealDelay(index)}
              className={cx(
                "relative rounded-lg border p-6",
                inverse
                  ? "border-paper/15 bg-ink/15"
                  : "border-rule bg-paper shadow-(--shadow-card)",
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cx("tabular text-code", inverse ? "text-brand-on-band" : "text-ink-3")}
                >
                  Step {String(index + 1).padStart(2, "0")}
                </span>
                <span
                  aria-hidden="true"
                  className={cx(
                    "h-px flex-1 border-t border-dashed",
                    inverse ? "border-paper/25" : "border-rule",
                  )}
                />
                {variant === "cards" && step.icon ? (
                  <Icon
                    name={iconName}
                    size="md"
                    decorative
                    className={inverse ? "text-paper/70" : "text-ink-3"}
                  />
                ) : null}
              </div>
              <h3 className={cx("mt-4 text-h3", inverse ? "text-paper" : "text-ink")}>
                {step.title}
              </h3>
              <p className={cx("mt-2 text-sm", inverse ? "text-paper/80" : "text-ink-2")}>
                {step.text}
              </p>
            </Reveal>
          );
        })}
      </ol>
    </Section>
  );
}
