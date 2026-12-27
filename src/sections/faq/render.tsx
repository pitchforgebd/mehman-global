import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

/**
 * Questions and answers — docs/03 section 3.7.
 *
 * Native `<details>`, so it opens without JavaScript, is searchable by the
 * browser's find-in-page, and needs no ARIA of its own (docs/09 section 7).
 *
 * The FAQPage JSON-LD is emitted by the page, not here: a page with two FAQ
 * sections must still publish one block of structured data, and only the page
 * knows that (docs/08 section A3).
 */
export function FaqSection({ section, headingId }: SectionProps<"faq">) {
  const inverse = section.theme === "inverse";

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <div className="grid gap-[clamp(1.75rem,5vw,4.5rem)] lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <Reveal>
          <Heading id={headingId} {...headingProps(section.heading)} />
        </Reveal>

        <div
          className={cx(
            "divide-y border-t-2 border-b",
            inverse
              ? "divide-paper/15 border-t-sun border-b-paper/15"
              : "divide-rule border-t-brand-band border-b-rule",
          )}
        >
          {section.data.items.map((item, index) => (
            <Reveal key={item.question} delay={revealDelay(index)} distance={8}>
              <details className="group/faq">
                <summary
                  className={cx(
                    "flex cursor-pointer list-none items-center justify-between gap-5 py-[1.375rem] text-[1.15rem] leading-[1.3] font-[650] [&::-webkit-details-marker]:hidden",
                    inverse ? "text-paper" : "text-ink",
                  )}
                >
                  {item.question}
                  <Icon
                    name="plus"
                    size="lg"
                    decorative
                    className={cx(
                      "shrink-0 transition-transform duration-(--dur-fast) group-open/faq:rotate-45",
                      inverse ? "text-brand-on-band" : "text-brand",
                    )}
                  />
                </summary>
                <p
                  className={cx(
                    "max-w-[46rem] pr-12 pb-[1.625rem]",
                    inverse ? "text-paper/80" : "text-ink-2",
                  )}
                >
                  {item.answer}
                </p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}
