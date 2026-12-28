import type { IconName } from "@/icons/registry";
import { iconRegistry } from "@/icons/registry";
import { cx } from "@/lib/cx";

/** One scale, one stroke (unslop). 16 inline, 20 UI, 24 section, 36 where the icon leads a column. */
const SIZES = { sm: 16, md: 20, lg: 24, xl: 36 } as const;

type IconProps = {
  name: IconName;
  size?: keyof typeof SIZES;
  className?: string;
} & ({ label: string; decorative?: false } | { decorative: true; label?: never });

/**
 * The only way icons enter the UI — docs/09 section 6.
 *
 * `label` or `decorative` is required at the type level, so an icon-only
 * control cannot ship without an accessible name (docs/15 section 6).
 * Icons take the colour of their text role and never carry their own.
 */
export function Icon({ name, size = "md", className, ...rest }: IconProps) {
  const Glyph = iconRegistry[name];
  const px = SIZES[size];

  return (
    <Glyph
      width={px}
      height={px}
      weight="regular"
      aria-hidden={rest.decorative ? true : undefined}
      aria-label={rest.decorative ? undefined : rest.label}
      role={rest.decorative ? undefined : "img"}
      focusable="false"
      className={cx("shrink-0", className)}
    />
  );
}
