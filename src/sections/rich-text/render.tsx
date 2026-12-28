import { Heading } from "@/components/ui/Heading";
import { Reveal } from "@/components/motion/Reveal";
import { RichText } from "@/components/site/RichText";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { uniqueSlugs } from "@/lib/slug";
import type { SectionProps } from "@/sections/render-props";

/**
 * Editorial prose — docs/04 section 3.
 *
 * Rendered from Tiptap JSON through the whitelist renderer, never as HTML.
 * `two-column` splits the blocks side by side and `wide` lets them run.
 * `narrow` sets the heading beside the prose; once there are four titled
 * blocks it is a document rather than a passage (the policies), and the
 * heading's column lists them as links that stay in view.
 */
export function RichTextSection({ section, headingId }: SectionProps<"rich-text">) {
  const { data, variant } = section;
  const heading = <Heading id={headingId} {...headingProps(section.heading)} />;

  const titles = data.blocks.map((block) => block.title ?? "");
  const isDocument = variant === "narrow" && titles.filter(Boolean).length >= 4;
  const ids = uniqueSlugs(titles);
  const hasHeading = Boolean(section.heading?.title || section.heading?.eyebrow);

  const blocks = data.blocks.map((block, index) => (
    <article
      key={block.title ?? index}
      {...(isDocument && block.title ? { id: ids[index] } : {})}
      className="flex flex-col gap-4"
    >
      {block.title ? (
        <h3 className={isDocument ? "text-[1.65rem] leading-tight font-bold" : "text-h3"}>
          {block.title}
        </h3>
      ) : null}
      <RichText doc={block.body} className="text-[1.08rem]" />
    </article>
  ));

  if (variant === "narrow") {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <div
          className={cx(
            "grid gap-[clamp(1.75rem,5vw,4.5rem)]",
            isDocument
              ? "lg:grid-cols-[minmax(0,3fr)_minmax(0,8fr)]"
              : hasHeading && "lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]",
          )}
        >
          {isDocument ? (
            <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
              {heading}
              <nav aria-label="On this page">
                <ul>
                  {data.blocks.map((block, index) =>
                    block.title ? (
                      <li key={block.title}>
                        <a
                          href={`#${ids[index]}`}
                          className="block border-l-[3px] border-rule py-2 pl-4 transition-colors duration-(--dur-fast) hover:border-sun hover:text-brand-deep [[data-theme='inverse']_&]:hover:text-sun"
                        >
                          {block.title}
                        </a>
                      </li>
                    ) : null,
                  )}
                </ul>
              </nav>
            </div>
          ) : (
            heading
          )}
          <div className="flex max-w-[46rem] flex-col gap-10">{blocks}</div>
        </div>
      </Section>
    );
  }

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>{heading}</Reveal>
      <Reveal
        className={cx(
          hasHeading && "mt-[clamp(1.75rem,4vw,3.25rem)]",
          "gap-[clamp(2rem,5.5vw,5.25rem)]",
          variant === "two-column" ? "grid md:grid-cols-2" : "flex flex-col",
        )}
      >
        {blocks}
      </Reveal>
    </Section>
  );
}
