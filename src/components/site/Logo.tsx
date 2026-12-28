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
 * an admin actually configures `branding.logoMediaId`. Once one is set, it
 * renders everywhere this component is used, header included (Phase 10b) —
 * the earlier, icon-only-header exception this comment used to describe was
 * removed once the Branding screen gained a size control (`logoScale`): a
 * white-box-on-inverse-theme upload was a real risk with no way to fix it
 * from the admin, which is a reason to let the admin size the image to the
 * header, not a reason to hide it there regardless of what they upload. The
 * screen's own help text still warns about a non-transparent file.
 */
export function Logo({
  className,
  href = "/",
  showWordmark = true,
  wordmarkClassName,
  size = "md",
  logoSrc,
  /** A percentage of the size below — `branding.logoScale`, 100 by default. */
  scale = 100,
  siteName = "Mehman Global Services",
  licenceNumber = "RL-2337",
}: {
  className?: string | undefined;
  href?: string | null;
  showWordmark?: boolean;
  wordmarkClassName?: string | undefined;
  /** `lg` for the footer, where the block leads and has the room. */
  size?: "md" | "lg";
  /** A configured logo image, resolved by the caller. */
  logoSrc?: string | undefined;
  scale?: number;
  siteName?: string;
  licenceNumber?: string;
}) {
  const showImage = Boolean(logoSrc);
  const basePx = size === "lg" ? 64 : 48;
  const px = Math.round((basePx * scale) / 100);

  const mark = showImage ? (
    <NextImage
      src={logoSrc!}
      alt=""
      width={px}
      height={px}
      className="shrink-0 object-contain"
      style={{ width: px, height: px }}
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
        <span className={cx("flex min-w-0 flex-col", wordmarkClassName)}>
          <span
            className={cx(
              "font-display text-[1.1rem] leading-[1.15] font-bold text-ink [font-stretch:104%] sm:whitespace-nowrap",
              "[[data-theme='inverse']_&]:text-paper",
            )}
          >
            {siteName}
          </span>
          <span className="mt-0.5 text-[0.84rem] leading-snug text-ink-2 [[data-theme='inverse']_&]:text-paper/75">
            Govt. licence {licenceNumber}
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
      {...(showWordmark && !wordmarkClassName
        ? {}
        : { "aria-label": `MGS, ${siteName} Govt. licence ${licenceNumber} — home` })}
    >
      {content}
    </NextLink>
  );
}
