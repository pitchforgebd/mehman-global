import NextLink from "next/link";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { IconChip } from "@/components/ui/IconChip";
import { MediaFrame } from "@/components/site/MediaFrame";
import { PhotoCaption } from "@/components/site/PhotoCaption";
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
import { mediaImgProps } from "@/lib/media-url";

/**
 * The workhorse grid — docs/04 section 3.
 *
 * Five variants of one type, because they are the same content at different
 * weights (D-055): `icon` for services, `image` for categories, `numbered` for
 * ordered reasons, `link-tile` for jump targets, `compact` for a dense set of
 * sectors.
 *
 * **They are five shapes, not one shape five times** (D-075, restyled to the
 * owner's reference design in D-078):
 *
 *  - `icon` is a card with an icon chip, a title, a line and where it goes.
 *  - `numbered` is open blocks led by a large figure, with no rules at all.
 *  - `image` is a photograph with a brand block across its lower-left corner.
 *  - `compact` and `link-tile` keep the tile, which is what they are for.
 *
 * The whole card is the link where it has one, rather than a card with a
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

  if (variant === "icon") {
    return (
      <Section {...envelopeProps(section)} labelledBy={headingId}>
        <Reveal>
          <Heading id={headingId} {...headingProps(section.heading)} />
        </Reveal>

        <ul className={cx("mt-12 grid gap-5", COLUMNS[data.columns])}>
          {data.cards.map((card, index) => (
            <Reveal as="li" key={`${card.title}-${index}`} delay={revealDelay(index)}>
              <ServiceCard card={card} index_={ctx.linkIndex} />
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
              <CategoryCard card={card} index_={ctx.linkIndex} />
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
 * The service card: an icon chip, what it is, one line, and where it goes.
 * One shadow step on hover and a border that moves to brand — no lift, because
 * a card that jumps under the cursor is the thing unslop bans, not the card.
 */
const CARD_SHELL = [
  "group/card flex h-full flex-col gap-4 rounded-lg border border-rule bg-paper p-6 md:p-7",
  "shadow-(--shadow-card) transition-[border-color,box-shadow] duration-(--dur-fast)",
  "[[data-theme='inverse']_&]:border-paper/15 [[data-theme='inverse']_&]:bg-ink/15",
].join(" ");

function ServiceCard({ card, index_ }: { card: Card; index_: LinkIndex }) {
  return (
    <CardLink
      card={card}
      index_={index_}
      className={cx(CARD_SHELL, "hover:border-brand hover:shadow-(--shadow-card-hover)")}
    >
      <IconChip name={iconFor(card)} />

      <h3 className="text-h3 text-ink transition-colors duration-(--dur-fast) group-hover/card:text-brand-deep [[data-theme='inverse']_&]:text-paper">
        {card.title}
      </h3>

      {card.text ? (
        <p className="text-ink-2 [[data-theme='inverse']_&]:text-paper/80">{card.text}</p>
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

/** A photograph with a brand block across its corner — the shared device. */
function CategoryCard({ card, index_ }: { card: Card; index_: LinkIndex }) {
  const resolved = card.link ? resolveLink(card.link, index_) : null;

  return (
    <PhotoCaption
      brief={card.media?.brief ?? card.title}
      ratio={card.media?.ratio ?? "4/3"}
      {...(card.media?.src ? { src: card.media.src, alt: card.media.alt ?? "" } : {})}
      {...(card.tag ? { eyebrow: card.tag } : {})}
      title={card.title}
      href={resolved?.href ?? null}
      {...(resolved?.popup ? { popup: resolved.popup } : {})}
    >
      {card.text ? (
        <p className="text-sm text-ink-2 [[data-theme='inverse']_&]:text-paper/80">{card.text}</p>
      ) : null}
    </PhotoCaption>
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
      {/* eslint-disable-next-line @next/next/no-img-element -- variants are built by the media pipeline, so the loader is bypassed on purpose */}
      <img
        {...(card.media?.src ? mediaImgProps(card.media.src) : {})}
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
        {card.tag ? <span className="text-label text-paper/80">{card.tag}</span> : null}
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

        {card.tag ? (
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
