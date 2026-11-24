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
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <div
        className={cx(
          "mt-10 max-w-3xl divide-y border-t border-b",
          inverse ? "divide-paper/15 border-paper/15" : "divide-rule border-rule",
        )}
      >
        {section.data.items.map((item, index) => (
          <Reveal key={item.question} delay={revealDelay(index)} distance={8}>
            <details className="group/faq">
              <summary
                className={cx(
                  "flex cursor-pointer list-none items-start justify-between gap-4 py-5 font-medium",
                  "focus-visible:outline-brand",
                  inverse ? "text-paper" : "text-ink",
                )}
              >
                {item.question}
                <Icon
                  name="caretDown"
                  size="md"
                  decorative
                  className={cx(
                    "mt-0.5 shrink-0 transition-transform duration-(--dur-fast) group-open/faq:rotate-180",
                    inverse ? "text-paper/70" : "text-ink-3",
                  )}
                />
              </summary>
              <p className={cx("measure pb-5 text-sm", inverse ? "text-paper/80" : "text-ink-2")}>
                {item.answer}
              </p>
            </details>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
