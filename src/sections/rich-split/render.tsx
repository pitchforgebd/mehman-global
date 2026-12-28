import { ActionLink } from "@/components/site/ActionLink";
import { Heading } from "@/components/ui/Heading";
import { MediaImage } from "@/components/site/MediaImage";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { Ticks } from "@/components/ui/Ticks";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * Text beside a photograph — docs/03 section 3.1 items 3 and 4, D-167.
 *
 * The variant says which side the image takes, so two splits in a row do not
 * read as the same block twice. Without a photograph (or with `text-only`) the
 * heading takes the narrow column and the prose the wide one, so an empty photo
 * slot never shows as a hole.
 *
 * Badges sit on the photograph's corner as a yellow plate.
 */
export function RichSplitSection({ section, ctx, headingId }: SectionProps<"rich-split">) {
  const { data, variant } = section;
  const photo = variant !== "text-only" && data.media.src ? data.media : null;
  const mediaLeft = variant === "image-left";

  const heading = <Heading id={headingId} {...headingProps(section.heading)} />;
  const prose = (
    <>
      {data.body.map((paragraph) => (
        <p
          key={paragraph.slice(0, 32)}
          className="text-[1.08rem] text-ink-2 [[data-theme='inverse']_&]:text-paper/80"
        >
          {paragraph}
        </p>
      ))}
      <Ticks items={data.bullets} className="mt-2" />
      {!photo && data.badges.length > 0 ? <Plate badges={data.badges} /> : null}
      {data.cta ? (
        <div className="mt-3">
          <ActionLink link={data.cta} index={ctx.linkIndex} size="lg" />
        </div>
      ) : null}
    </>
  );

  if (!photo) {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <Reveal className="grid gap-[clamp(1.75rem,5vw,4.5rem)] lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          {heading}
          <div className="flex max-w-[46rem] flex-col items-start gap-[1.125rem]">{prose}</div>
        </Reveal>
      </Section>
    );
  }

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal className="grid items-center gap-[clamp(2rem,5.5vw,5.25rem)] md:grid-cols-2">
        <figure className={cx(!mediaLeft && "md:order-2")}>
          <div className="relative">
            <div className="aspect-5/4 overflow-hidden rounded-sm">
              <MediaImage media={photo.src ?? ""} alt={photo.alt ?? ""} />
            </div>
            {data.badges.length > 0 ? (
              <Plate
                badges={data.badges}
                className="absolute bottom-0 left-0 rounded-tl-none rounded-br-none"
              />
            ) : null}
          </div>
          {photo.caption ? (
            <figcaption className="mt-3 text-[0.95rem] text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
              {photo.caption}
            </figcaption>
          ) : null}
          {data.collage.some((image) => image.src) ? (
            <div className="mt-4 grid grid-cols-2 gap-4">
              {data.collage.map((image) =>
                image.src ? (
                  <div key={image.src} className="aspect-4/3 overflow-hidden rounded-sm">
                    <MediaImage
                      media={image.src}
                      alt={image.alt ?? ""}
                      sizes="(min-width: 768px) 25vw, 50vw"
                    />
                  </div>
                ) : null,
              )}
            </div>
          ) : null}
        </figure>

        <div className="flex flex-col items-start gap-[1.125rem]">
          {heading}
          {prose}
        </div>
      </Reveal>
    </Section>
  );
}

function Plate({
  badges,
  className,
}: {
  badges: { label: string; value: string }[];
  className?: string;
}) {
  return (
    <dl className={cx("flex overflow-hidden rounded-sm bg-sun text-ink", className)}>
      {badges.map((badge, index) => (
        <div
          key={badge.label}
          className={cx(
            "px-5 py-3.5 sm:px-[1.625rem] sm:py-[1.125rem]",
            index > 0 && "border-l-2 border-dashed border-ink/35",
          )}
        >
          <dt className="text-[0.95rem] leading-[1.35]">{badge.label}</dt>
          <dd className="text-[clamp(1.3rem,2.4vw,1.75rem)] leading-[1.1] font-[750] [font-stretch:112%]">
            {badge.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
