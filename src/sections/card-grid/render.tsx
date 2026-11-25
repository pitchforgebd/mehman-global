import NextLink from "next/link";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { MediaFrame } from "@/components/site/MediaFrame";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { iconRegistry, type IconName } from "@/icons/registry";
import { resolveLink } from "@/sections/link";
import { revealDelay } from "@/lib/reveal-delay";
import type { CardGridData } from "@/sections/card-grid/schema";
import type { LinkIndex } from "@/sections/link";
import type { SectionProps } from "@/sections/render-props";

/**
 * The workhorse grid — docs/04 section 3.
 *
 * Five variants of one type, because they are the same content at different
 * weights (D-055): `icon` for services, `image` for categories, `numbered` for
 * ordered reasons, `link-tile` for jump targets, `compact` for a dense set of
 * sectors. Phase 1 shipped three separate section types for this, which meant
 * three schemas and three editors for one card.
 *
 * The whole tile is the link where a card has one, rather than a card with a
 * "Read more" stub inside it.
 */
type Card = CardGridData["cards"][number];

const COLUMNS = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
} as const;

export function CardGridSection({ section, ctx, headingId }: SectionProps<"card-grid">) {
  const { data, variant } = section;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ul
        className={cx(
          "mt-12 grid gap-5",
          COLUMNS[data.columns],
          variant === "compact" && "grid-cols-2 gap-4",
        )}
      >
        {data.cards.map((card, index) => (
          <Reveal as="li" key={`${card.title}-${index}`} delay={revealDelay(index)}>
            <CardBody card={card} index={index} variant={variant} index_={ctx.linkIndex} />
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}

function CardBody({
  card,
  index,
  variant,
  index_,
}: {
  card: Card;
  index: number;
  variant: string;
  index_: LinkIndex;
}) {
  const resolved = card.link ? resolveLink(card.link, index_) : null;
  const href = resolved?.href ?? null;

  // A compact tile with a photograph is a photograph: the picture is texture
  // behind the label, under a heavy flat tint so the label stays readable over
  // whatever it happens to be. The sector tiles on the home page are this, and
  // they were plain cards for about an hour after the three grid types were
  // merged (D-055) until a screenshot showed it.
  const asPhotoTile = variant === "compact" && Boolean(card.media?.src);

  const inner = asPhotoTile ? (
    <PhotoTile card={card} />
  ) : (
    <CardInner card={card} index={index} variant={variant} />
  );

  const shell = cx(
    "group/card relative isolate flex h-full flex-col overflow-hidden rounded-lg border transition-[border-color,box-shadow,transform] duration-(--dur-fast)",
    asPhotoTile
      ? "border-rule shadow-(--shadow-card) hover:-translate-y-0.5 hover:shadow-(--shadow-card-hover)"
      : cx(
          "[[data-theme='inverse']_&]:border-paper/15 [[data-theme='inverse']_&]:bg-ink/15",
          "border-rule bg-paper shadow-(--shadow-card)",
          href && "hover:-translate-y-0.5 hover:border-brand hover:shadow-(--shadow-card-hover)",
        ),
  );

  if (!href) return <div className={shell}>{inner}</div>;

  return (
    <NextLink
      href={href}
      className={cx(shell, "focus-visible:border-brand")}
      {...(resolved?.popup ? { "data-popup": resolved.popup } : {})}
    >
      {inner}
    </NextLink>
  );
}

function PhotoTile({ card }: { card: Card }) {
  const iconName = (card.icon && card.icon in iconRegistry ? card.icon : "suitcase") as IconName;

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- plain file until
          the media library lands in Phase 4. */}
      <img
        src={card.media?.src}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-(--dur-slow) ease-(--ease-out-soft) group-hover/card:scale-105"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-brand-band/88 transition-colors duration-(--dur-fast) group-hover/card:bg-brand-band/82"
      />

      <div data-theme="inverse" className="flex min-h-36 flex-col gap-2 p-5 sm:p-6">
        <Icon name={iconName} size="lg" decorative className="text-paper/80" />
        <span className="mt-auto font-medium text-paper">{card.title}</span>
        {card.text ? <span className="text-sm text-paper/85">{card.text}</span> : null}
      </div>
    </>
  );
}

function CardInner({ card, index, variant }: { card: Card; index: number; variant: string }) {
  const iconName = (card.icon && card.icon in iconRegistry ? card.icon : "suitcase") as IconName;
  const showImage = (variant === "image" || variant === "link-tile") && card.media;
  const compact = variant === "compact";

  return (
    <>
      {showImage && card.media ? (
        <div className="relative">
          <MediaFrame
            brief={card.media.brief}
            ratio={card.media.ratio}
            {...(card.media.src ? { src: card.media.src, alt: card.media.alt ?? "" } : {})}
            className="rounded-none border-0"
          />
          {card.tag ? (
            <span className="absolute top-3 left-3 rounded-xs bg-paper/95 px-2 py-1 text-label text-ink">
              {card.tag}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className={cx("flex flex-1 flex-col gap-3", compact ? "p-5" : "p-6")}>
        {variant === "icon" ? (
          <span className="flex size-12 items-center justify-center rounded-md bg-brand-band text-brand-on-band transition-colors duration-(--dur-fast) group-hover/card:bg-brand-bright group-hover/card:text-brand-band">
            <Icon name={iconName} size="lg" decorative />
          </span>
        ) : null}

        {variant === "numbered" ? (
          <span aria-hidden="true" className="tabular text-code text-brand-deep">
            {String(index + 1).padStart(2, "0")}
          </span>
        ) : null}

        {compact && card.icon ? (
          <Icon
            name={iconName}
            size="lg"
            decorative
            className="text-brand-deep [[data-theme='inverse']_&]:text-brand-on-band"
          />
        ) : null}

        {card.tag && !showImage ? (
          <span className="w-fit rounded-xs bg-paper-2 px-2 py-1 text-label text-ink-2">
            {card.tag}
          </span>
        ) : null}

        <h3
          className={cx(
            compact ? "mt-auto font-medium" : "mt-1 text-h3",
            "text-ink [[data-theme='inverse']_&]:text-paper",
          )}
        >
          {card.title}
        </h3>

        {card.text ? (
          <p className="text-sm text-ink-2 [[data-theme='inverse']_&]:text-paper/80">{card.text}</p>
        ) : null}

        {card.link ? (
          <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-medium text-brand-deep [[data-theme='inverse']_&]:text-brand-on-band">
            {card.link.label}
            <Icon
              name="arrowRight"
              size="sm"
              decorative
              className="transition-transform duration-(--dur-fast) group-hover/card:translate-x-0.5"
            />
          </span>
        ) : null}
      </div>
    </>
  );
}
