import { Heading } from "@/components/ui/Heading";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Deployment steps — docs/09 section 5, D-166.
 *
 * Numbered circles on a dashed route line, the last one yellow: the arrival.
 * Across the page from `lg`, down it below. `vertical` keeps the downward line
 * at every width, for a page where the steps carry longer text.
 *
 * An ordered list, because the order is the meaning. The line is decorative;
 * list position is what a screen reader announces, so the drawn number is
 * hidden from it. The stored `icon` is no longer drawn.
 */
export function ProcessStepsSection({ section, headingId }: SectionProps<"process-steps">) {
  const { data, variant } = section;
  const inverse = section.theme === "inverse";
  const across = variant !== "vertical";
  const last = data.steps.length - 1;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ol
        className={cx(
          "mt-[clamp(1.75rem,4vw,3.25rem)] grid",
          across ? "lg:grid-cols-(--steps)" : "max-w-3xl",
        )}
        style={{ "--steps": `repeat(${data.steps.length}, minmax(0, 1fr))` } as React.CSSProperties}
      >
        {data.steps.map((step, index) => (
          <Reveal
            as="li"
            key={step.title}
            delay={revealDelay(index)}
            distance={10}
            className={cx(
              "relative pl-16",
              index === last ? "pb-0" : "pb-[1.875rem]",
              across && "lg:pt-[3.875rem] lg:pr-[1.375rem] lg:pb-0 lg:pl-0",
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                "absolute top-0 left-0 z-1 grid size-[2.625rem] place-items-center rounded-full font-bold tabular-nums",
                index === last
                  ? "bg-sun text-ink"
                  : inverse
                    ? "bg-paper text-brand-band"
                    : "bg-brand-band text-paper",
              )}
            >
              {index + 1}
            </span>
            {index === last ? null : (
              <span
                aria-hidden="true"
                className={cx(
                  "absolute top-[2.625rem] bottom-0 left-5 border-l-2 border-dashed",
                  inverse ? "border-paper/35" : "border-field/70",
                  across &&
                    "lg:top-5 lg:right-0 lg:bottom-auto lg:left-[2.625rem] lg:border-t-2 lg:border-l-0",
                )}
              />
            )}
            <h3 className={cx("pt-1.5 text-h3 lg:pt-0", inverse ? "text-paper" : "text-ink")}>
              {step.title}
            </h3>
            <p className={cx("mt-2 text-base", inverse ? "text-paper/80" : "text-ink-2")}>
              {step.text}
            </p>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}
