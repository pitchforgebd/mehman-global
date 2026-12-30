import { ActionLink } from "@/components/site/ActionLink";
import { CARD, CARD_LINK, CardShell, MoreLabel, PhotoCard } from "@/components/site/PhotoCard";
import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { MediaImage } from "@/components/site/MediaImage";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { iconRegistry, type IconName } from "@/icons/registry";
import { resolveOrNull, type LinkIndex } from "@/sections/link";
import { revealDelay } from "@/lib/reveal-delay";
import { offeringCopy, serviceCopy, type OfferingListKey } from "@/content/module-copy";
import type { ManagedOffering, ServiceLink } from "@/content/contract";
import type { CardGridData } from "@/sections/card-grid/schema";
import type { SectionContext } from "@/sections/context";
import type { SectionProps } from "@/sections/render-props";

/**
 * The workhorse grid — docs/04 section 3, drawn to the redesign in D-167.
 *
 * Five variants of one type, because they are the same content at different
 * weights (D-055), and five shapes so a page of them is not one shape five
 * times:
 *
 *  - `icon`      photographs filling tall tiles once every card has one (the
 *                services), otherwise columns led by an icon under one rule.
 *  - `image`     a photograph over a title and a line.
 *  - `link-tile` the same card, for jump targets.
 *  - `numbered`  title left, explanation right, one rule per row.
 *  - `compact`   short rows with a petrol block or a small photograph.
 */
type Card = CardGridData["cards"][number];

/** How many of a screen's entries a section shows. */
const HOME_CARDS = 4;
/** Six fill the tile rows exactly: wide and two, then two and wide. */
const HOME_SERVICES = 6;

function serviceCard(service: ServiceLink): Card {
  return {
    title: service.title,
    text: service.summary,
    ...(service.image
      ? {
          media: {
            brief: service.title,
            ratio: "4/3",
            src: service.image,
            alt: service.imageAlt ?? "",
          },
        }
      : {}),
    link: {
      kind: "page",
      pageId: service.pageId,
      label: serviceCopy.cardLabel,
      style: "link",
    },
  };
}

function offeringCard(item: ManagedOffering, list: OfferingListKey): Card {
  const copy = offeringCopy[list];
  return {
    title: item.title,
    text: item.shortDescription,
    ...(item.image
      ? { media: { brief: item.title, ratio: "4/3", src: item.image, alt: item.imageAlt ?? "" } }
      : {}),
    link: {
      kind: "url",
      href: `${copy.path}/${item.slug}`,
      newTab: false,
      label: copy.cardLabel,
      style: "link",
    },
  };
}

/** The chosen screen's cards, or the typed ones while it has no entry. */
function cardsFrom(data: CardGridData, ctx: SectionContext): readonly Card[] {
  if (data.source === "manual") return data.cards;
  if (data.source === "services") {
    return ctx.services.length > 0
      ? ctx.services
          .filter((service) => service.showOnHome !== false)
          .slice(0, HOME_SERVICES)
          .map(serviceCard)
      : data.cards;
  }
  const list = data.source;
  const kept =
    list === "job-categories" ? ctx.managed.jobCategories : ctx.managed.employerSolutions;
  if (ctx.managed.allHidden?.includes(list)) return [];
  return kept.length > 0
    ? kept
        .filter((item) => item.showOnHome)
        .slice(0, HOME_CARDS)
        .map((item) => offeringCard(item, list))
    : data.cards;
}

export function CardGridSection({ section, ctx, headingId }: SectionProps<"card-grid">) {
  const { data, variant } = section;
  const source = cardsFrom(data, ctx);
  // The screen has entries and none is marked for this place: that is a choice
  // to show none, not a reason to bring the typed cards back.
  if (source.length === 0) return null;

  const cards = source.map((card, index) => ({
    card,
    key: `${card.title}-${index}`,
    link: linkOf(card, ctx.linkIndex),
  }));

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>
      <div className="mt-[clamp(1.75rem,4vw,3.25rem)]">{body()}</div>
      {data.actions.length > 0 ? (
        <div className="mt-[clamp(1.75rem,3vw,2.5rem)] flex flex-wrap justify-center gap-3">
          {data.actions.map((action, index) => (
            <ActionLink
              key={action.label}
              link={action}
              index={ctx.linkIndex}
              size="lg"
              {...(index === 0 ? { icon: "arrowRight" as const } : {})}
            />
          ))}
        </div>
      ) : null}
    </Section>
  );

  function body() {
    if (variant === "numbered") {
      return (
        <ol className="border-t border-rule [[data-theme='inverse']_&]:border-paper/20">
          {cards.map(({ card, key, link }, index) => (
            <Reveal as="li" key={key} delay={revealDelay(index)} distance={10}>
              <CardShell
                {...link}
                className="group/card grid gap-x-10 gap-y-3 border-b border-rule py-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] [[data-theme='inverse']_&]:border-paper/20"
              >
                <h3 className="text-[clamp(1.3rem,2.2vw,1.75rem)] leading-tight font-[650] [font-stretch:108%]">
                  {card.title}
                </h3>
                <div className="flex flex-col items-start gap-3">
                  {card.text ? (
                    <p className="text-[1.1rem] text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
                      {card.text}
                    </p>
                  ) : null}
                  {link.label ? <MoreLabel>{link.label}</MoreLabel> : null}
                </div>
              </CardShell>
            </Reveal>
          ))}
        </ol>
      );
    }

    if (variant === "compact") {
      return (
        <ul className="grid gap-x-3.5 gap-y-7 md:grid-cols-2">
          {cards.map(({ card, key, link }, index) => (
            <Reveal as="li" key={key} delay={revealDelay(index)}>
              <CardShell
                {...link}
                className={cx(
                  CARD,
                  "grid min-h-32 grid-cols-[5.75rem_minmax(0,1fr)] sm:grid-cols-[8rem_minmax(0,1fr)]",
                  link.href && CARD_LINK,
                )}
              >
                {card.media?.src ? (
                  <div className="relative overflow-hidden">
                    <MediaImage
                      media={card.media.src}
                      alt={card.media.alt ?? ""}
                      sizes="8rem"
                      className="absolute inset-0"
                    />
                  </div>
                ) : (
                  <div className="grid place-items-center bg-brand-band text-sun">
                    <Icon name={iconFor(card)} size="xl" decorative />
                  </div>
                )}
                <div className="flex flex-col items-start gap-1.5 self-center p-4 sm:px-[1.375rem] sm:py-5">
                  {card.tag ? <Tag>{card.tag}</Tag> : null}
                  <h3 className="text-h3 text-ink">{card.title}</h3>
                  {card.text ? <p className="text-base text-ink-2">{card.text}</p> : null}
                  {link.label ? <More>{link.label}</More> : null}
                </div>
              </CardShell>
            </Reveal>
          ))}
        </ul>
      );
    }

    if (variant === "icon") {
      return cards.every(({ card }) => card.media?.src) ? (
        <PhotoTiles cards={cards} />
      ) : (
        <IconColumns cards={cards} />
      );
    }

    return (
      <ul
        className={cx(
          "grid gap-x-5 gap-y-7 sm:grid-cols-2",
          data.columns === 3 && "lg:grid-cols-3",
          data.columns === 4 && "lg:grid-cols-4",
        )}
      >
        {cards.map(({ card, key, link }, index) => (
          <Reveal as="li" key={key} delay={revealDelay(index)}>
            <PhotoCard
              src={card.media?.src}
              alt={card.media?.alt}
              tag={card.tag}
              title={card.title}
              text={card.text}
              more={link.label}
              href={link.href}
              popup={link.popup}
              accent={data.columns === 4}
            />
          </Reveal>
        ))}
      </ul>
    );
  }
}

type Entry = { card: Card; key: string; link: ReturnType<typeof linkOf> };

/**
 * Photograph tiles, four across. The first and last are double width when that
 * fills the rows exactly (six tiles), so the grid has a rhythm and no hole.
 *
 * The words sit on a petrol foot that is opaque where they start, so their
 * contrast does not depend on the photograph.
 */
function PhotoTiles({ cards }: { cards: Entry[] }) {
  const wide = cards.length === 6;
  return (
    <ul
      data-theme="inverse"
      className={cx(
        "grid gap-x-4 gap-y-7 sm:grid-cols-2",
        cards.length % 3 === 0 && !wide ? "lg:grid-cols-3" : "lg:grid-cols-4",
      )}
    >
      {cards.map(({ card, key, link }, index) => (
        <Reveal
          as="li"
          key={key}
          delay={revealDelay(index)}
          className={cx(wide && (index === 0 || index === 5) && "lg:col-span-2")}
        >
          <CardShell
            {...link}
            className={cx(
              "group/card relative isolate flex h-full min-h-[17rem] flex-col justify-end overflow-hidden rounded-sm bg-brand-band text-paper shadow-(--shadow-lift) sm:min-h-[24.375rem]",
              link.href && CARD_LINK,
            )}
          >
            <div className="absolute inset-0 -z-10">
              <MediaImage
                media={card.media?.src ?? ""}
                alt={card.media?.alt ?? ""}
                sizes="(min-width: 1024px) 40rem, (min-width: 640px) 50vw, 100vw"
              />
            </div>
            <div className="flex flex-col items-start tile-foot px-6 pt-16 pb-6">
              <h3 className="text-[1.32rem] leading-tight font-[650] [font-stretch:108%]">
                {card.title}
              </h3>
              {card.text ? (
                <p className="mt-2 max-w-[30rem] text-base text-paper/90">{card.text}</p>
              ) : null}
              {link.label ? <MoreLabel className="mt-3.5">{link.label}</MoreLabel> : null}
            </div>
          </CardShell>
        </Reveal>
      ))}
    </ul>
  );
}

/** Icon, title, line: columns under one heavy rule, divided by hairlines. */
function IconColumns({ cards }: { cards: Entry[] }) {
  return (
    <ul
      className={cx(
        "feature-columns",
        cards.length % 4 === 0 || cards.length > 6 ? "lg:grid-cols-4" : "lg:grid-cols-3",
        cards.length === 2 && "lg:grid-cols-2",
      )}
    >
      {cards.map(({ card, key, link }, index) => (
        <Reveal as="li" key={key} delay={revealDelay(index)} distance={10}>
          <CardShell {...link} className="group/card flex h-full flex-col items-start">
            <Icon name={iconFor(card)} size="xl" decorative className="feature-icon" />
            <h3 className="mt-[1.125rem] text-h3">{card.title}</h3>
            {card.text ? (
              <p className="mt-2 text-base text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
                {card.text}
              </p>
            ) : null}
            {link.label ? <MoreLabel className="mt-4">{link.label}</MoreLabel> : null}
          </CardShell>
        </Reveal>
      ))}
    </ul>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1 rounded-xs bg-sun px-2.5 py-0.5 text-[0.88rem] font-semibold text-ink">
      {children}
    </span>
  );
}

/** The arrow label on a white card, whatever colour the section behind it is. */
function More({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 pt-1 font-semibold text-brand-deep">
      {children}
      <Icon name="arrowRight" size="sm" decorative />
    </span>
  );
}

function linkOf(card: Card, index: LinkIndex) {
  const resolved = card.link ? resolveOrNull(card.link, index) : null;
  return {
    href: resolved?.href ?? null,
    popup: resolved?.popup,
    label: card.link && resolved?.href ? card.link.label : undefined,
  };
}

function iconFor(card: Card): IconName {
  return (card.icon && card.icon in iconRegistry ? card.icon : "suitcase") as IconName;
}
