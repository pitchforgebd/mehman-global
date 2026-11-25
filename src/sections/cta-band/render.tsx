import { ActionLink } from "@/components/site/ActionLink";
import { MediaFrame } from "@/components/site/MediaFrame";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * Closing CTA — one sentence, at most two buttons, never a gradient
 * (docs/09 section 5).
 *
 * `statement` sets the line large and alone, for a mission-style close;
 * `split` puts a photograph beside it.
 */
export function CtaBandSection({ section, ctx, headingId }: SectionProps<"cta-band">) {
  const { data, variant } = section;
  const inverse = section.theme === "inverse";

  const text = (
    <div className="flex flex-col gap-3">
      <h2
        id={headingId}
        className={cx(
          "text-balance",
          variant === "statement" ? "max-w-[24ch] text-display-lg" : "max-w-[20ch] text-h2",
        )}
      >
        {data.title}
      </h2>
      {data.text ? (
        <p className={cx("max-w-[52ch]", inverse ? "text-paper/70" : "text-ink-2")}>{data.text}</p>
      ) : null}
    </div>
  );

  const buttons = (
    <div className="flex flex-shrink-0 flex-wrap items-center gap-3">
      {data.ctas.map((cta, index) => (
        <ActionLink
          key={cta.label}
          link={cta}
          index={ctx.linkIndex}
          size="lg"
          {...(index === 0 ? { icon: "arrowRight" as const } : {})}
        />
      ))}
    </div>
  );

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <span data-closing-cta hidden />
      <Reveal>
        {variant === "split" && data.media ? (
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="flex flex-col gap-8">
              {text}
              {buttons}
            </div>
            <MediaFrame
              brief={data.media.brief}
              ratio={data.media.ratio}
              {...(data.media.src ? { src: data.media.src, alt: data.media.alt ?? "" } : {})}
              className="rounded-lg"
            />
          </div>
        ) : (
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            {text}
            {buttons}
          </div>
        )}
      </Reveal>
    </Section>
  );
}
