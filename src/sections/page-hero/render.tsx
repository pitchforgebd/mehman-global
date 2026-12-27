import { ActionLink } from "@/components/site/ActionLink";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Eyebrow } from "@/components/ui/Heading";
import { MediaImage } from "@/components/site/MediaImage";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { RouteCode } from "@/components/ui/DataLabel";
import { cx } from "@/lib/cx";
import type { SectionProps } from "@/sections/render-props";

/** Left edge of the site container, for text inside a full-bleed grid. */
const CONTAINER_LEFT = "pl-[max(5vw,1.25rem,calc((100vw-var(--container-site))/2))]";

/**
 * The opening block of an interior page — docs/03 section 3, D-166.
 *
 * Always petrol, whatever theme was stored, because it is the one block that
 * makes the site's pages read as one site. The breadcrumb sits inside it and
 * the photograph fills the right half to the edge of the window. Without a
 * photograph the route map stands behind the text instead, unless the editor
 * set a background photograph; an empty photo slot prints nothing.
 *
 * It carries the page's `h1`, so nothing here starts transparent and the
 * heading is in the server HTML (docs/08 section A1).
 */
export function PageHeroSection({ section, ctx, headingId }: SectionProps<"page-hero">) {
  const { data, variant } = section;
  const compact = variant === "compact";
  const photo = data.media?.src ? { src: data.media.src, alt: data.media.alt ?? "" } : null;

  return (
    <section
      id={section.anchor}
      data-theme="inverse"
      aria-labelledby={headingId}
      className={cx(
        "relative isolate overflow-hidden bg-brand-band text-paper",
        photo && "grid lg:min-h-[28.75rem] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]",
      )}
    >
      {section.backgroundImage ? (
        <>
          <ParallaxLayer image={section.backgroundImage} />
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-brand-band/88" />
        </>
      ) : photo ? null : (
        <span
          aria-hidden="true"
          className="absolute -top-[10%] -right-[6%] -z-1 aspect-[1140/560] w-[150%] bg-[url(/img/hero-map.svg)] [mask-image:linear-gradient(90deg,transparent_8%,black_60%)] bg-contain bg-no-repeat lg:w-[78%]"
        />
      )}

      <div
        className={cx(
          CONTAINER_LEFT,
          "flex flex-col items-start pt-[2.125rem] pr-[clamp(1.25rem,4vw,4rem)] pb-[clamp(2.75rem,5vw,4.25rem)]",
        )}
      >
        {data.showBreadcrumb && ctx.breadcrumbs.length > 0 ? (
          <Breadcrumbs
            items={ctx.breadcrumbs}
            className={
              compact ? "mb-[clamp(1.5rem,3vw,2.5rem)]" : "mb-[clamp(1.75rem,4vw,3.375rem)]"
            }
          />
        ) : null}

        {data.eyebrow ? (
          <Eyebrow className="mb-3">{data.eyebrow}</Eyebrow>
        ) : data.route ? (
          <RouteCode from={data.route.from} to={data.route.to} className="mb-3" />
        ) : null}

        <h1 id={headingId} className="max-w-[22ch] text-display-lg text-balance">
          {data.title}
        </h1>

        {data.intro ? (
          <p className="mt-5 max-w-[37rem] text-[1.18rem] text-paper/85">{data.intro}</p>
        ) : null}

        {data.ctas.length > 0 ? (
          <div className="mt-[1.875rem] flex flex-wrap items-center gap-3">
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
          <dl className="mt-[2.125rem] flex flex-wrap overflow-hidden rounded-lg bg-sun text-ink">
            {data.badges.map((badge, index) => (
              <div
                key={badge.label}
                className={cx(
                  "px-[1.375rem] py-3 leading-[1.3]",
                  index > 0 && "border-l-2 border-dashed border-ink/35",
                )}
              >
                <dt className="text-[0.92rem]">{badge.label}</dt>
                <dd className="text-[1.12rem] font-bold">{badge.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>

      {photo ? (
        <div className="relative h-[16.875rem] lg:h-auto">
          <div className="absolute inset-0">
            <MediaImage media={photo.src} alt={photo.alt} priority />
          </div>
        </div>
      ) : null}
    </section>
  );
}
