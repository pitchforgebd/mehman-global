import NextLink from "next/link";

import { Icon } from "@/icons/Icon";
import { MediaFrame, type MediaRatio } from "@/components/site/MediaFrame";
import { cx } from "@/lib/cx";

/**
 * A photograph with a solid brand block overlapping its lower-left corner, and
 * a round arrow in the opposite corner — D-078.
 *
 * This is the device that does most of the work in the owner's reference
 * design, and the reason it looks modern: something sits **across** the edge of
 * something else, so the page has depth without any shadow or gradient. It is
 * used by the corridor cards, the category cards and the blog post cards, so
 * all three are one component rather than three near-copies.
 *
 * The block is a solid fill, not a tint over the photograph. A tint would make
 * the label's contrast depend on whatever is underneath it, which is exactly
 * the problem the hero scrim has to be measured for; a solid block is a known
 * surface and `white on brand` is asserted in tests/unit/contrast.test.ts.
 */
export function PhotoCaption({
  src,
  brief,
  alt,
  ratio = "4/3",
  eyebrow,
  title,
  href,
  popup,
  size = "md",
  tone = "brand",
  children,
}: {
  src?: string | undefined;
  /** What photograph belongs here, for the placeholder frame. */
  brief: string;
  alt?: string | undefined;
  ratio?: MediaRatio;
  /** Small line above the title inside the block — a route code, a date. */
  eyebrow?: React.ReactNode;
  title: string;
  href?: string | null | undefined;
  popup?: string | undefined;
  size?: "sm" | "md";
  /**
   * `brand` is the solid green block the corridors and categories use.
   * `paper` is the white card the blog uses, which is the same device in the
   * reference design wherever the photograph is the subject rather than the
   * label.
   */
  tone?: "brand" | "paper";
  /** Anything below the photograph: cities, trades, an excerpt. */
  children?: React.ReactNode;
}) {
  const frame = (
    <div className="relative">
      <MediaFrame
        brief={brief}
        ratio={ratio}
        {...(src ? { src, alt: alt ?? "" } : {})}
        className="rounded-lg border-0"
      />

      {/* The overlap. `-mb-6` pulls the block below the photograph's edge, and
          the wrapper's padding leaves room for it, so nothing is positioned
          absolutely against a height this component does not control. */}
      <div
        className={cx(
          "relative -mt-10 ml-4 flex flex-col gap-1 rounded-md",
          tone === "brand"
            ? "bg-brand text-brand-ink"
            : "border border-rule bg-paper text-ink shadow-(--shadow-card)",
          // The right margin only exists to clear the round arrow. Without a
          // link there is no arrow, so the gap would be arbitrary.
          href ? "mr-14" : "mr-4",
          size === "md" ? "p-4" : "p-3",
        )}
      >
        {/* Full white, not white at 85%: that measured 4.24:1 on the brand
            green and axe failed it on three pages. Hierarchy inside the block
            comes from size and weight, which is the rule anyway (docs/09 §3). */}
        {eyebrow ? (
          <span className={cx("text-code", tone === "paper" && "text-brand-deep")}>{eyebrow}</span>
        ) : null}
        <h3 className={cx("font-medium text-balance", size === "md" ? "text-h3" : "text-base")}>
          {title}
        </h3>
      </div>

      {href ? (
        <span
          aria-hidden="true"
          className="absolute right-0 bottom-0 flex size-11 items-center justify-center rounded-full bg-brand text-brand-ink transition-colors duration-(--dur-fast) group-hover/photo:bg-brand-deep"
        >
          <Icon name="arrowUpRight" size="md" decorative />
        </span>
      ) : null}
    </div>
  );

  const body = (
    <>
      {frame}
      {children ? <div className="mt-4 flex flex-col gap-2">{children}</div> : null}
    </>
  );

  if (!href) return <div className="flex h-full flex-col">{body}</div>;

  return (
    // No `aria-label`. The card's own text is its accessible name, which is
    // what WCAG 2.5.3 wants: a label that does not contain the visible text
    // breaks speech input, and axe failed exactly that here. The round arrow
    // is decoration inside the link, so it needs no name of its own.
    <NextLink
      href={href}
      className="group/photo flex h-full flex-col rounded-lg focus-visible:outline-offset-4"
      {...(popup ? { "data-popup": popup } : {})}
    >
      {body}
    </NextLink>
  );
}
