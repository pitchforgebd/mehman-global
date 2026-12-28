import NextLink from "next/link";

import { Icon } from "@/icons/Icon";
import { MediaImage } from "@/components/site/MediaImage";
import { cx } from "@/lib/cx";

/** "View service →", the way every card says where it goes. */
export function MoreLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2 font-semibold text-brand-deep",
        "[[data-theme='inverse']_&]:text-brand-on-band",
        className,
      )}
    >
      {children}
      <Icon
        name="arrowRight"
        size="sm"
        decorative
        className="transition-transform duration-(--dur-fast) group-hover/card:translate-x-1"
      />
    </span>
  );
}

/** Wraps a card in its link when it has one, and in a plain box when it does not. */
export function CardShell({
  href,
  popup,
  className,
  children,
}: {
  href?: string | null | undefined;
  popup?: string | undefined;
  className: string;
  children: React.ReactNode;
}) {
  if (!href) return <div className={className}>{children}</div>;
  return (
    <NextLink href={href} className={className} {...(popup ? { "data-popup": popup } : {})}>
      {children}
    </NextLink>
  );
}

/** White card on a petrol-tinted shadow; one that is a link lifts on hover. */
export const CARD =
  "group/card flex h-full flex-col overflow-hidden rounded-sm bg-paper text-ink shadow-(--shadow-lift)";
export const CARD_LINK =
  "transition-[transform,box-shadow] duration-(--dur-base) hover:-translate-y-1 hover:shadow-(--shadow-lift-hover)";

/**
 * A photograph over a title and a line of text — docs/09 section 5, D-167.
 *
 * Categories, services, sectors and posts are all this card, so a set of any of
 * them reads as one site. Without a photograph the text simply starts at the
 * top: an empty frame would tell a visitor that something is missing.
 *
 * The card stays white on every section colour, and carries `data-theme` so
 * that nothing inside it takes the colours of a dark section around it.
 */
export function PhotoCard({
  src,
  alt = "",
  tag,
  title,
  text,
  more,
  meta,
  href,
  popup,
  accent = false,
}: {
  src?: string | undefined;
  alt?: string | undefined;
  tag?: string | undefined;
  title: string;
  text?: string | undefined;
  more?: string | undefined;
  meta?: React.ReactNode;
  href?: string | null | undefined;
  popup?: string | undefined;
  /** The yellow line under the photograph, for the four-across category rows. */
  accent?: boolean;
}) {
  return (
    <CardShell href={href} popup={popup} className={cx(CARD, href && CARD_LINK)}>
      {src ? (
        <div
          className={cx(
            "overflow-hidden",
            accent
              ? "aspect-4/3 border-b-4 border-sun [[data-theme='muted']_&]:border-brand"
              : "aspect-3/2",
          )}
        >
          <MediaImage
            media={src}
            alt={alt}
            sizes="(min-width: 1024px) 25rem, (min-width: 640px) 50vw, 100vw"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col gap-2 px-[1.375rem] pt-5 pb-6">
        {tag ? (
          <span className="self-start rounded-xs bg-sun px-2.5 py-0.5 text-[0.88rem] font-semibold text-ink">
            {tag}
          </span>
        ) : null}
        <h3 className="text-h3 text-ink">{title}</h3>
        {text ? <p className="text-base text-ink-2">{text}</p> : null}
        {meta}
        {more ? (
          <span className="mt-auto inline-flex items-center gap-2 pt-2 font-semibold text-brand-deep">
            {more}
            <Icon
              name="arrowRight"
              size="sm"
              decorative
              className="transition-transform duration-(--dur-fast) group-hover/card:translate-x-1"
            />
          </span>
        ) : null}
      </div>
    </CardShell>
  );
}
