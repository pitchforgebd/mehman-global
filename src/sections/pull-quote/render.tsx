import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { envelopeProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * One line, set large, to break a long page — docs/03 section 3.7.
 *
 * A real `<blockquote>` with its attribution in a `<cite>`, so the quote is
 * structural rather than just big text.
 */
export function PullQuoteSection({ section }: SectionProps<"pull-quote">) {
  return (
    <Section {...envelopeProps(section)}>
      <Reveal>
        <figure className="flex flex-col gap-6">
          <blockquote className="max-w-[24em] text-[clamp(1.5rem,3.1vw,2.5rem)] leading-[1.2] font-[650] text-balance [font-stretch:108%]">
            {section.data.quote}
          </blockquote>
          {section.data.attribution ? (
            <figcaption className="text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
              <cite className="not-italic">{section.data.attribution}</cite>
            </figcaption>
          ) : null}
        </figure>
      </Reveal>
    </Section>
  );
}
