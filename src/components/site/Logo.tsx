import NextLink from "next/link";
import NextImage from "next/image";

import { cx } from "@/lib/cx";

/**
 * Mark plus wordmark set in our own type — the shape unslop prescribes and the
 * right call regardless: the full circular badge with curved licence text is
 * artwork for documents and the OG image, not for 40px of header chrome.
 *
 * The mark is inline SVG rather than an <img> so it inherits `currentColor` and
 * works on both paper and the ink footer. The supplied logo is a JPEG on solid
 * white, which would show a white box on the inverse sections.
 *
 * **`logoSrc` is additive, not a replacement (Phase 9a).** The inline SVG mark
 * stays the unconditional default — nothing on the current site changes until
 * an admin actually configures `branding.logoMediaId` — and even once one is
 * set, it only ever renders beside the wordmark (`showWordmark` contexts): the
 * icon-only header slot keeps the SVG mark regardless, because a resized
 * arbitrary upload is exactly the "white box on the inverse theme" risk this
 * file's own comment above already names, and the inverse footer is where
 * that risk is highest. The branding screen's own help text is what warns
 * against that, not this component trying to detect or fix it.
 */
export function Logo({
  className,
  href = "/",
  showWordmark = true,
  size = "md",
  logoSrc,
  siteName = "Mehman Global Services",
  licenceNumber = "RL-2337",
}: {
  className?: string | undefined;
  href?: string | null;
  showWordmark?: boolean;
  /** `lg` for the footer, where the block leads and has the room. */
  size?: "md" | "lg";
  /** A configured logo image, resolved by the caller. Only used where the
      wordmark also shows — see the comment above. */
  logoSrc?: string | undefined;
  siteName?: string;
  licenceNumber?: string;
}) {
  const showImage = Boolean(logoSrc) && showWordmark;

  const mark = showImage ? (
    <NextImage
      src={logoSrc!}
      alt=""
      width={size === "lg" ? 64 : 48}
      height={size === "lg" ? 64 : 48}
      className={cx("shrink-0 object-contain", size === "lg" ? "size-16" : "size-12")}
    />
  ) : (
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
  );

  const content = (
    <>
      {mark}

      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span
            className={cx(
              "font-display font-semibold text-ink [[data-theme='inverse']_&]:text-paper",
              size === "lg" ? "text-xl" : "text-base",
            )}
          >
            {siteName}
          </span>
          <span className="mt-1 text-label text-ink-3 [[data-theme='inverse']_&]:text-paper/70">
            Licence {licenceNumber}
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
      {...(showWordmark ? {} : { "aria-label": `MGS, ${siteName} — home` })}
    >
      {content}
    </NextLink>
  );
}
