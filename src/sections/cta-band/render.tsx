import { ActionLink } from "@/components/site/ActionLink";
import { MediaFrame } from "@/components/site/MediaFrame";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * Closing CTA — one sentence, at most two buttons (docs/09 section 5, D-166).
 *
 * A yellow strip on every page that places one. The footer's own call to
 * action is the green one, and it stands down when a page ends with this
 * (globals.css), so a visitor never meets both in a row.
 *
 * `statement` sets the line large; `split` puts a photograph beside it.
 */
export function CtaBandSection({ section, ctx, headingId }: SectionProps<"cta-band">) {
  const { data, variant } = section;
  const photo = variant === "split" && data.media?.src ? data.media : null;

  const text = (
    <div className="flex max-w-[44rem] flex-col gap-2.5">
      <h2
        id={headingId}
        className={cx("text-balance", variant === "statement" ? "text-display-lg" : "text-h2")}
      >
        {data.title}
      </h2>
      {data.text ? <p className="text-[1.08rem]">{data.text}</p> : null}
    </div>
  );

  const buttons = (
    <div className="flex flex-wrap items-center gap-3">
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
    <Section
      {...envelopeProps(section)}
      theme="default"
      surface="sun"
      spacing="compact"
      labelledBy={headingId}
    >
      <span data-closing-cta hidden />
      <Reveal>
        {photo ? (
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="flex flex-col gap-8">
              {text}
              {buttons}
            </div>
            <MediaFrame
              brief={photo.brief}
              ratio={photo.ratio}
              {...(photo.src ? { src: photo.src, alt: photo.alt ?? "" } : {})}
              className="rounded-sm"
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
            {text}
            {buttons}
          </div>
        )}
      </Reveal>
    </Section>
  );
}
