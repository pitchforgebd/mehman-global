import { ActionLink } from "@/components/site/ActionLink";
import { DataBadge } from "@/components/ui/Badge";
import { MediaFrame } from "@/components/site/MediaFrame";
import { PillEyebrow } from "@/components/ui/Heading";
import { RouteCode } from "@/components/ui/DataLabel";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * The opening block of an interior page — docs/03 section 3.
 *
 * It carries the page's `h1`, so nothing here starts transparent and the
 * heading is in the server HTML (docs/08 section A1).
 *
 * `compact` is for the form pages, where the form is the content and the hero
 * should get out of its way.
 *
 * The eyebrow is the same pill every section heading uses (D-078), except
 * where the page has a route code — `DAC → RUH` is the signature detail and
 * putting it in a chip would make it decoration.
 */
export function PageHeroSection({ section, ctx, headingId }: SectionProps<"page-hero">) {
  const { data, variant } = section;
  const compact = variant === "compact";
  // The picture layout is chosen by the layout setting *or* by there being a
  // photograph: an editor who adds one to the text-only layout expects to see
  // it, not a field that saved and did nothing. `with-image` with no photograph
  // yet still shows the "Photo required" frame, as before.
  const withImage = !compact && data.media && (variant === "with-image" || Boolean(data.media.src));

  return (
    <Section
      {...envelopeProps(section)}
      spacing={compact ? "compact" : section.spacing}
      labelledBy={headingId}
    >
      <div
        className={cx(
          "grid items-center gap-10",
          withImage && "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16",
        )}
      >
        <div className="flex flex-col gap-5">
          {data.route ? (
            <RouteCode from={data.route.from} to={data.route.to} />
          ) : data.eyebrow ? (
            <PillEyebrow>{data.eyebrow}</PillEyebrow>
          ) : null}

          <h1
            id={headingId}
            className={cx(
              "max-w-[18ch] text-balance",
              compact ? "text-display-lg" : "text-display-xl",
            )}
          >
            {data.title}
          </h1>

          {data.intro ? <p className="measure text-body-lg text-ink-2">{data.intro}</p> : null}

          {data.ctas.length > 0 ? (
            <div className="mt-2 flex flex-wrap items-center gap-3">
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
          ) : null}

          {data.badges.length > 0 ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-rule pt-5">
              {data.badges.map((badge) => (
                <DataBadge key={badge.label} label={badge.label} value={badge.value} />
              ))}
            </div>
          ) : null}
        </div>

        {withImage && data.media ? (
          <MediaFrame
            brief={data.media.brief}
            ratio={data.media.ratio}
            priority
            {...(data.media.src ? { src: data.media.src, alt: data.media.alt ?? "" } : {})}
            className="rounded-lg"
          />
        ) : null}
      </div>
    </Section>
  );
}
