import { BlogHeader } from "@/components/site/blog";
import { MediaImage } from "@/components/site/MediaImage";
import { PhotoCard } from "@/components/site/PhotoCard";
import { RichText } from "@/components/site/RichText";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import type { Crumb, ManagedClient, ManagedOffering } from "@/content/contract";
import {
  clientCopy,
  clientCrumbs,
  offeringCopy,
  offeringCrumbs,
  type OfferingListKey,
} from "@/content/module-copy";
import { mediaImgProps } from "@/lib/media-url";
import { cx } from "@/lib/cx";

/**
 * The pages behind the dashboard's listings (D-168): the two list pages, one
 * category or solution, one client. Every one takes its words from the entry
 * or from `module-copy`, and leaves out what the entry does not have.
 */
function OfferingCards({ list, items }: { list: OfferingListKey; items: ManagedOffering[] }) {
  const copy = offeringCopy[list];
  return (
    <ul className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.id}>
          <PhotoCard
            src={item.image}
            alt={item.imageAlt}
            title={item.title}
            text={item.shortDescription}
            more={copy.cardLabel}
            href={`${copy.path}/${item.slug}`}
            accent
          />
        </li>
      ))}
    </ul>
  );
}

function ClosingBand({ list }: { list: OfferingListKey }) {
  const copy = offeringCopy[list];
  return (
    <Section surface="sun" spacing="compact" labelledBy="listing-cta">
      <span data-closing-cta hidden />
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
        <div className="flex max-w-[44rem] flex-col gap-2.5">
          <h2 id="listing-cta" className="text-h2 text-balance">
            {copy.closingTitle}
          </h2>
          <p className="text-[1.08rem]">{copy.closingText}</p>
        </div>
        <ButtonLink
          href={copy.action.href}
          size="lg"
          icon="arrowRight"
          data-popup={copy.action.popup}
        >
          {copy.action.label}
        </ButtonLink>
      </div>
    </Section>
  );
}

export function OfferingListPage({
  list,
  items,
}: {
  list: OfferingListKey;
  items: readonly ManagedOffering[];
}) {
  const copy = offeringCopy[list];
  const crumbs = offeringCrumbs(list);
  return (
    <>
      <BlogHeader crumbs={crumbs} eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} />
      <Section spacing="default">
        {items.length > 0 ? (
          <>
            <h2 className="sr-only">{copy.title}</h2>
            <OfferingCards list={list} items={[...items]} />
          </>
        ) : (
          <p className="measure text-[1.12rem] text-ink-2">{copy.empty}</p>
        )}
      </Section>
      <ClosingBand list={list} />
    </>
  );
}

/** Breadcrumbs, a picture or a logo, the title and a line, on petrol. */
function DetailHeader({
  crumbs,
  visual,
  wideVisual = false,
  title,
  text,
  children,
}: {
  crumbs: Crumb[];
  visual: React.ReactNode;
  wideVisual?: boolean;
  title: string;
  text?: string | undefined;
  children?: React.ReactNode;
}) {
  return (
    <section data-theme="inverse" className="bg-brand-band text-paper">
      <div className="px-(--container-inset) pt-[1.875rem] pb-[clamp(2.5rem,5vw,4rem)]">
        <Breadcrumbs items={crumbs} className="mb-[clamp(1.5rem,3vw,2.5rem)]" />
        <div
          className={cx(
            "grid items-center gap-[clamp(1.5rem,4vw,3.5rem)]",
            visual !== null &&
              (wideVisual
                ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
                : "md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]"),
          )}
        >
          {visual}
          <div className="flex flex-col items-start">
            <h1 className="text-display-lg text-balance">{title}</h1>
            {text ? (
              <p className="mt-4 max-w-[40rem] text-[1.18rem] text-paper/85">{text}</p>
            ) : null}
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

export function OfferingDetailPage({
  list,
  item,
  others,
}: {
  list: OfferingListKey;
  item: ManagedOffering;
  others: ManagedOffering[];
}) {
  const copy = offeringCopy[list];
  const crumbs = offeringCrumbs(list, item.title);
  return (
    <>
      <DetailHeader
        crumbs={crumbs}
        wideVisual
        visual={
          item.image ? (
            <div className="aspect-3/2 overflow-hidden rounded-lg">
              <MediaImage
                media={item.image}
                alt={item.imageAlt ?? ""}
                priority
                sizes="(min-width: 768px) 45vw, 100vw"
              />
            </div>
          ) : null
        }
        title={item.title}
        text={item.shortDescription}
      >
        <ButtonLink
          href={copy.action.href}
          size="lg"
          icon="arrowRight"
          data-popup={copy.action.popup}
          className="mt-7"
        >
          {copy.action.label}
        </ButtonLink>
      </DetailHeader>

      {item.longDescription ? (
        <Section spacing="default">
          <RichText doc={item.longDescription} className="max-w-[46rem] text-[1.12rem]" />
        </Section>
      ) : null}

      {others.length > 0 ? (
        <Section spacing="default" theme="muted" labelledBy="other-listings">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <Heading id="other-listings" eyebrow={copy.eyebrow} title={copy.othersTitle} />
            <ButtonLink href={copy.path} variant="secondary" size="lg">
              {copy.othersLabel}
            </ButtonLink>
          </div>
          <div className="mt-[clamp(1.75rem,4vw,3.25rem)]">
            <OfferingCards list={list} items={others} />
          </div>
        </Section>
      ) : null}
      <ClosingBand list={list} />
    </>
  );
}

export function ClientDetailPage({ client }: { client: ManagedClient }) {
  const crumbs = clientCrumbs(client.name);
  const website = client.websiteUrl ? (
    <a
      href={client.websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-brand-deep underline underline-offset-4"
    >
      {clientCopy.website}
    </a>
  ) : null;
  return (
    <>
      <DetailHeader
        crumbs={crumbs}
        visual={
          client.src ? (
            <div className="grid aspect-16/10 max-w-[17rem] place-items-center rounded-lg bg-paper p-[1.625rem] md:max-w-none">
              {/* eslint-disable-next-line @next/next/no-img-element -- see MediaImage */}
              <img
                {...mediaImgProps(client.src)}
                sizes="320px"
                alt={client.name}
                className="h-full w-full object-contain"
              />
            </div>
          ) : null
        }
        title={client.name}
        text={client.shortDescription}
      />
      {client.longDescription || website ? (
        <Section spacing="default">
          {client.longDescription ? (
            <RichText doc={client.longDescription} className="max-w-[46rem] text-[1.12rem]" />
          ) : null}
          {website ? <p className={cx(client.longDescription ? "mt-8" : "")}>{website}</p> : null}
        </Section>
      ) : null}
    </>
  );
}
