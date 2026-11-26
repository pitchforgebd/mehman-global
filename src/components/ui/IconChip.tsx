import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { IconName } from "@/icons/registry";

/**
 * An icon inside a tinted circle — D-078.
 *
 * `docs/09 §2` bans "the icon-in-a-pastel-circle grid repeated on every
 * section", and that ban was right about the repetition: it is how a page
 * turns into a template. The owner's reference design uses the chip, so it
 * stays, with the part that caused the ban removed — the chip appears on
 * **service cards, feature rows and contact cards only**, and never as the
 * whole content of a section.
 *
 * One size, one stroke, one tint. The icon takes the chip's text colour, as
 * every icon on this site does (docs/09 §6).
 */
export function IconChip({
  name,
  size = "md",
  tone = "auto",
  className,
}: {
  name: IconName;
  /** `sm` for inline rows, `md` for cards. */
  size?: "sm" | "md";
  /**
   * `auto` follows the section theme. `onPaper` pins the light colours, for a
   * paper card sitting **inside** an inverse section — the theme selector
   * matches any ancestor, so without this the chip turns paper-on-paper and
   * disappears. The forms hit the same thing on the home page band.
   */
  tone?: "auto" | "onPaper";
  className?: string | undefined;
}) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        // A tint is a new surface, so the icon colour is the deep shade on
        // light and plain paper on the band (D-039).
        "bg-brand/10 text-brand-deep",
        tone === "auto" &&
          "[[data-theme='inverse']_&]:bg-paper/10 [[data-theme='inverse']_&]:text-paper",
        size === "md" ? "size-12" : "size-10",
        className,
      )}
    >
      <Icon name={name} size={size === "md" ? "lg" : "md"} decorative />
    </span>
  );
}
