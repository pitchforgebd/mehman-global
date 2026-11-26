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
 * sectors.
 *
 * **They are five shapes, not one shape five times** (D-075). Every variant
 * used to render as the same grid of bordered cards, which is why three of
 * them appearing on one page made it look like a template:
 *
 *  - `icon` is an index — full-width rows on hairlines, like a schedule of
 *    services on a contract. No boxes and no icon-in-a-tile.
 *  - `numbered` is open blocks led by a large figure, with no rules at all.
 *  - `image` is photographs with captions under them, not cards with pictures
 *    inside them.
 *  - `compact` and `link-tile` keep the tile, which is what they are for.
 *
 * The whole row or tile is the link where a card has one, rather than a card
 * with a "Read more" stub inside it.
 */
type Card = CardGridData["cards"][number];

const COLUMNS = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
} as const;

export function CardGridSection({ section, ctx, headingId }: SectionProps<"card-grid">) {
  const { data, variant } = section;

  if (variant === "icon") {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <Reveal>
          <Heading id={headingId} {...headingProps(section.heading)} />
        </Reveal>

        <ul className="mt-10 border-t border-rule [[data-theme='inverse']_&]:border-paper/15">
          {data.cards.map((card, index) => (
            <Reveal
              as="li"
              key={`${card.title}-${index}`}
              delay={revealDelay(index)}
              distance={10}
              className="border-b border-rule [[data-theme='inverse']_&]:border-paper/15"
            >
              <IndexRow card={card} index_={ctx.linkIndex} />
            </Reveal>
          ))}
        </ul>
      </Section>
    );
  }

  if (variant === "numbered") {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <Reveal>
          <Heading id={headingId} {...headingProps(section.heading)} />
        </Reveal>

        <ol className={cx("mt-12 grid gap-x-8 gap-y-10", COLUMNS[data.columns])}>
          {data.cards.map((card, index) => (
            <Reveal as="li" key={`${card.title}-${index}`} delay={revealDelay(index)}>
              <NumberedBlock card={card} index={index} index_={ctx.linkIndex} />
            </Reveal>
          ))}
        </ol>
      </Section>
    );
  }

  if (variant === "image") {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <Reveal>
          <Heading id={headingId} {...headingProps(section.heading)} />
        </Reveal>

        <ul className={cx("mt-12 grid gap-x-6 gap-y-10", COLUMNS[data.columns])}>
          {data.cards.map((card, index) => (
            <Reveal as="li" key={`${card.title}-${index}`} delay={revealDelay(index)}>
              <PhotoCaption card={card} index_={ctx.linkIndex} />
            </Reveal>
          ))}
        </ul>
      </Section>
    );
  }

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
            <TileCard card={card} variant={variant} index_={ctx.linkIndex} />
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}

/** Wraps children in the card's link when it has one, and in nothing when it does not. */
function CardLink({
  card,
  index_,
  className,
  children,
}: {
  card: Card;
  index_: LinkIndex;
  className: string;
  children: React.ReactNode;
}) {
  const resolved = card.link ? resolveLink(card.link, index_) : null;
  if (!resolved?.href) return <div className={className}>{children}</div>;

  return (
    <NextLink
      href={resolved.href}
      className={className}
      {...(resolved.popup ? { "data-popup": resolved.popup } : {})}
    >
      {children}
    </NextLink>
  );
}

function iconFor(card: Card): IconName {
  return (card.icon && card.icon in iconRegistry ? card.icon : "suitcase") as IconName;
}

/**
 * A row on a schedule: icon, name, what it covers, and where it goes. The icon
 * sits in a fixed column so every title starts on the same line.
 */
function IndexRow({ card, index_ }: { card: Card; index_: LinkIndex }) {
  return (
    <CardLink
      card={card}
      index_={index_}
      className="group/row grid items-baseline gap-x-6 gap-y-2 py-6 md:grid-cols-[1.5rem_minmax(0,18rem)_minmax(0,1fr)_auto] md:py-7"
    >
      <Icon
        name={iconFor(card)}
        size="md"
        decorative
        className="hidden self-center text-ink-3 transition-colors duration-(--dur-fast) group-hover/row:text-brand-deep md:block [[data-theme='inverse']_&]:text-paper/70"
      />

      <h3 className="text-h3 text-ink transition-colors duration-(--dur-fast) group-hover/row:text-brand-deep [[data-theme='inverse']_&]:text-paper">
        {card.title}
      </h3>

      {card.text ? (
        <p className="text-ink-2 [[data-theme='inverse']_&]:text-paper/80">{card.text}</p>
      ) : (
        <span />
      )}

      {card.link ? (
        <span className="flex items-center gap-1.5 text-sm font-medium text-brand-deep [[data-theme='inverse']_&]:text-brand-on-band">
          {card.link.label}
          <Icon
            name="arrowRight"
            size="sm"
            decorative
            className="transition-transform duration-(--dur-fast) group-hover/row:translate-x-0.5"
          />
        </span>
      ) : null}
    </CardLink>
  );
}

/** A large figure, then the point. No box: the number is the structure. */
function NumberedBlock({ card, index, index_ }: { card: Card; index: number; index_: LinkIndex }) {
  return (
    <CardLink card={card} index_={index_} className="group/row flex h-full flex-col gap-3">
      {/* Large and quiet, but not decorative: the figure is the order, and a
          number set in the hairline colour fails contrast on every page that
          uses this variant — axe caught it on three of them. */}
      <span
        aria-hidden="true"
        className="tabular text-display-lg leading-none text-ink-3 [[data-theme='inverse']_&]:text-paper/70"
      >
        {String(index + 1).padStart(2, "0")}
      </span>

      <h3 className="text-h3 text-ink [[data-theme='inverse']_&]:text-paper">{card.title}</h3>

      {card.text ? (
        <p className="text-ink-2 [[data-theme='inverse']_&]:text-paper/80">{card.text}</p>
      ) : null}

      {card.link ? (
        <span className="mt-auto flex items-center gap-1.5 pt-3 text-sm font-medium text-brand-deep [[data-theme='inverse']_&]:text-brand-on-band">
          {card.link.label}
          <Icon
            name="arrowRight"
            size="sm"
            decorative
            className="transition-transform duration-(--dur-fast) group-hover/row:translate-x-0.5"
          />
        </span>
      ) : null}
    </CardLink>
  );
}

/** A photograph with its caption under it, the way a photograph is captioned. */
function PhotoCaption({ card, index_ }: { card: Card; index_: LinkIndex }) {
  return (
    <CardLink card={card} index_={index_} className="group/card flex h-full flex-col gap-4">
      <div className="relative overflow-hidden rounded-md">
        {card.media ? (
          <MediaFrame
            brief={card.media.brief}
            ratio={card.media.ratio}
            {...(card.media.src ? { src: card.media.src, alt: card.media.alt ?? "" } : {})}
            className="rounded-md border-0 transition-transform duration-(--dur-slow) ease-(--ease-out-soft) group-hover/card:scale-[1.03]"
          />
        ) : null}
        {card.tag ? (
          <span className="absolute top-3 left-3 rounded-xs bg-paper/95 px-2 py-1 text-label text-ink">
            {card.tag}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2">
        <h3 className="text-h3 text-ink transition-colors duration-(--dur-fast) group-hover/card:text-brand-deep [[data-theme='inverse']_&]:text-paper">
          {card.title}
        </h3>
        {card.text ? (
          <p className="text-sm text-ink-2 [[data-theme='inverse']_&]:text-paper/80">{card.text}</p>
        ) : null}
        {card.link ? (
          <span className="mt-auto flex items-center gap-1.5 pt-2 text-sm font-medium text-brand-deep [[data-theme='inverse']_&]:text-brand-on-band">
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
    </CardLink>
  );
}

/**
 * The tile shapes. A compact tile with a photograph is a photograph: the
 * picture is texture behind the label, under a heavy flat tint so the label
 * stays readable over whatever it happens to be.
 */
function TileCard({ card, variant, index_ }: { card: Card; variant: string; index_: LinkIndex }) {
  const asPhotoTile = variant === "compact" && Boolean(card.media?.src);

  const shell = cx(
    "group/card relative isolate flex h-full flex-col overflow-hidden rounded-lg border transition-[border-color,box-shadow] duration-(--dur-fast)",
    asPhotoTile
      ? "border-rule hover:border-brand"
      : cx(
          "[[data-theme='inverse']_&]:border-paper/15 [[data-theme='inverse']_&]:bg-ink/15",
          "border-rule bg-paper hover:border-brand",
        ),
  );

  return (
    <CardLink card={card} index_={index_} className={shell}>
      {asPhotoTile ? <PhotoTile card={card} /> : <TileInner card={card} variant={variant} />}
    </CardLink>
  );
}

function PhotoTile({ card }: { card: Card }) {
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
        <Icon name={iconFor(card)} size="lg" decorative className="text-paper/80" />
        <span className="mt-auto font-medium text-paper">{card.title}</span>
        {card.text ? <span className="text-sm text-paper/85">{card.text}</span> : null}
      </div>
    </>
  );
}

function TileInner({ card, variant }: { card: Card; variant: string }) {
  const showImage = variant === "link-tile" && card.media;
  const compact = variant === "compact";

  return (
    <>
      {showImage && card.media ? (
        <MediaFrame
          brief={card.media.brief}
          ratio={card.media.ratio}
          {...(card.media.src ? { src: card.media.src, alt: card.media.alt ?? "" } : {})}
          className="rounded-none border-0"
        />
      ) : null}

      <div className={cx("flex flex-1 flex-col gap-3", compact ? "p-5" : "p-6")}>
        {compact && card.icon ? (
          <Icon
            name={iconFor(card)}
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
