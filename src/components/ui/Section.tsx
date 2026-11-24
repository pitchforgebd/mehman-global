import { cx } from "@/lib/cx";
import { Container } from "@/components/ui/Container";
import { variants } from "@/lib/variants";

/**
 * The section envelope every content section sits in — docs/04 section 2.
 *
 * `theme` maps to the three background tones in docs/09 section 4 and nothing
 * else; editors never pick a free colour. `data-theme="inverse"` also switches
 * the focus ring to the bright logo green, which is the shade that clears 3:1
 * on ink.
 */
const section = variants({
  base: "relative",
  variants: {
    theme: {
      default: "bg-paper text-ink",
      muted: "bg-paper-2 text-ink",
      inverse: "bg-brand-band text-paper",
    },
    spacing: {
      default: "py-20 md:py-28",
      compact: "py-12 md:py-16",
      "none-top": "pb-20 md:pb-28",
      "none-bottom": "pt-20 md:pt-28",
      none: "",
    },
  },
  defaults: { theme: "default", spacing: "default" },
});

export type SectionTheme = "default" | "muted" | "inverse";
export type SectionSpacing = "default" | "compact" | "none-top" | "none-bottom" | "none";

export function Section({
  children,
  theme = "default",
  spacing = "default",
  anchor,
  labelledBy,
  className,
  bleed = false,
  backgroundImage,
}: {
  children: React.ReactNode;
  theme?: SectionTheme;
  spacing?: SectionSpacing;
  anchor?: string;
  /** id of the heading that names this section, for `aria-labelledby`. */
  labelledBy?: string;
  className?: string;
  /** Skip the container when the section manages its own full-bleed layout. */
  bleed?: boolean;
  /** Background photograph. Drifts on scroll where the browser supports it. */
  backgroundImage?: string;
}) {
  return (
    <section
      id={anchor}
      data-theme={theme}
      aria-labelledby={labelledBy}
      className={cx(
        section({ theme, spacing }),
        backgroundImage && "isolate overflow-hidden",
        className,
      )}
      style={anchor ? { scrollMarginTop: "6rem" } : undefined}
    >
      {backgroundImage ? (
        <>
          {/* The layer is oversized and drifts via a scroll-driven transform.
              background-attachment: fixed is avoided deliberately — it stutters
              badly on mobile. Where the timeline is unsupported this is simply
              a static background. */}
          <span
            aria-hidden="true"
            data-parallax-layer
            className="absolute inset-0 -z-20 overflow-hidden bg-cover bg-center will-change-transform"
            style={{ backgroundImage: `url(${backgroundImage})` }}
          />
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-brand-band/88" />
        </>
      ) : null}

      {bleed ? children : <Container>{children}</Container>}
    </section>
  );
}
