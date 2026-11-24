import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * One line, set large, to break a long page — docs/03 section 3.7.
 *
 * A real `<blockquote>` with its attribution in a `<cite>`, so the quote is
 * structural rather than just big text.
 */
export function PullQuoteSection({ section }: SectionProps<"pull-quote">) {
  const inverse = section.theme === "inverse";

  return (
    <Section {...envelopeProps(section)}>
      <Reveal>
        <figure className="flex flex-col gap-6 border-l-2 border-brand pl-6 md:pl-10">
          <blockquote
            className={cx(
              "measure text-display-lg leading-tight text-balance",
              inverse ? "text-paper" : "text-ink",
            )}
          >
            {section.data.quote}
          </blockquote>
          {section.data.attribution ? (
            <figcaption className={cx("text-label", inverse ? "text-paper/80" : "text-ink-3")}>
              <cite className="not-italic">{section.data.attribution}</cite>
            </figcaption>
          ) : null}
        </figure>
      </Reveal>
    </Section>
  );
}
