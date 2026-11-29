import NextLink from "next/link";

import { cx } from "@/lib/cx";

/**
 * Mark plus wordmark set in our own type — the shape unslop prescribes and the
 * right call regardless: the full circular badge with curved licence text is
 * artwork for documents and the OG image, not for 40px of header chrome.
 *
 * The mark is inline SVG rather than an <img> so it inherits `currentColor` and
 * works on both paper and the ink footer. The supplied logo is a JPEG on solid
 * white, which would show a white box on the inverse sections.
 */
export function Logo({
  className,
  href = "/",
  showWordmark = true,
  size = "md",
}: {
  className?: string | undefined;
  href?: string | null;
  showWordmark?: boolean;
  /** `lg` for the footer, where the block leads and has the room. */
  size?: "md" | "lg";
}) {
  const content = (
    <>
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        focusable="false"
        className={cx(
          "shrink-0 text-brand [[data-theme='inverse']_&]:text-brand-bright",
          size === "lg" ? "size-16" : "size-12",
        )}
      >
        <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="5" />
        <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <ellipse
          cx="50"
          cy="50"
          rx="30"
          ry="14"
          fill="none"
          stroke="var(--color-accent-bright)"
          strokeWidth="3.5"
          strokeLinecap="round"
          transform="rotate(-18 50 50)"
          opacity="0.9"
        />
        <text
          x="50"
          y="50"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="30"
          fontWeight="600"
          letterSpacing="-0.5"
          fill="currentColor"
          className="font-display"
        >
          MGS
        </text>
      </svg>

      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span
            className={cx(
              "font-display font-semibold text-ink [[data-theme='inverse']_&]:text-paper",
              size === "lg" ? "text-xl" : "text-base",
            )}
          >
            Mehman Global Services
          </span>
          <span className="mt-1 text-label text-ink-3 [[data-theme='inverse']_&]:text-paper/70">
            Licence RL-2337
          </span>
        </span>
      ) : null}
    </>
  );

  const classes = cx("inline-flex items-center gap-3", className);

  if (href === null) {
    return <span className={classes}>{content}</span>;
  }

  return (
    <NextLink
      href={href}
      className={classes}
      // WCAG 2.5.3 Label in Name: the accessible name has to contain the
      // visible text. With the wordmark shown that text already names the
      // link, so no label is added. Mark-only still renders "MGS" in the SVG —
      // visible even though the svg is aria-hidden — so the name must start
      // with it, or a speech-input user saying "MGS" would not match.
      {...(showWordmark ? {} : { "aria-label": "MGS, Mehman Global Services — home" })}
    >
      {content}
    </NextLink>
  );
}
