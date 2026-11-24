import { Heading } from "@/components/ui/Heading";
import { Reveal } from "@/components/motion/Reveal";
import { RichText } from "@/components/site/RichText";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * Editorial prose — docs/04 section 3.
 *
 * Rendered from Tiptap JSON through the whitelist renderer, never as HTML.
 * `narrow` holds the measure at reading width, `wide` lets it run, and
 * `two-column` splits the blocks side by side on a wide screen.
 */
export function RichTextSection({ section, headingId }: SectionProps<"rich-text">) {
  const { data, variant } = section;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <div
        className={cx(
          "mt-10 gap-10",
          variant === "two-column" ? "grid md:grid-cols-2 md:gap-14" : "flex flex-col",
        )}
      >
        {data.blocks.map((block, index) => (
          <Reveal key={block.title ?? index} delay={index * 0.04}>
            <article className={cx("flex flex-col gap-4", variant === "narrow" && "measure")}>
              {block.title ? <h3 className="text-h3">{block.title}</h3> : null}
              <RichText doc={block.body} />
            </article>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
