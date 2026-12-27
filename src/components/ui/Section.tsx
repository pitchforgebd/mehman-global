import { cx } from "@/lib/cx";
import { Container } from "@/components/ui/Container";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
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
    /**
     * Four steps, not one. Every section on the site used to be `default`,
     * which gave a 12,000px page the rhythm of a metronome — the reader has no
     * way to tell a moment from a list. `spacious` is for the one or two
     * sections a page is actually about; `compact` is for strips and rails.
     */
    spacing: {
      spacious: "py-[clamp(4rem,9vw,8rem)]",
      default: "py-[clamp(3.5rem,7.5vw,6.5rem)]",
      compact: "py-[clamp(2.5rem,5vw,4rem)]",
      "none-top": "pb-[clamp(3.5rem,7.5vw,6.5rem)]",
      "none-bottom": "pt-[clamp(3.5rem,7.5vw,6.5rem)]",
      none: "",
    },
  },
  defaults: { theme: "default", spacing: "default" },
});

export type SectionTheme = "default" | "muted" | "inverse";
export type SectionSpacing =
  "spacious" | "default" | "compact" | "none-top" | "none-bottom" | "none";

export function Section({
  children,
  theme = "default",
  spacing = "default",
  anchor,
  labelledBy,
  className,
  bleed = false,
  backgroundImage,
  surface,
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
  /** The two call-to-action fills. Sets the button pair and the focus ring. */
  surface?: "sun" | "green";
}) {
  return (
    <section
      id={anchor}
      data-theme={theme}
      {...(surface ? { "data-surface": surface } : {})}
      aria-labelledby={labelledBy}
      className={cx(
        section({ theme, spacing }),
        surface === "sun" && "bg-sun text-ink",
        surface === "green" && "bg-brand text-paper",
        backgroundImage && "isolate overflow-hidden",
        className,
      )}
      style={anchor ? { scrollMarginTop: "1rem" } : undefined}
    >
      {backgroundImage ? (
        <>
          <ParallaxLayer image={backgroundImage} />
          {/* The scrim follows the theme. It was always the dark band, so a
              light section that set a background photograph rendered ink text
              on a dark green picture — which is exactly what happened to the
              process steps when they moved off the band (D-077). A light
              scrim leaves the photograph as texture and nothing else. */}
          <span
            aria-hidden="true"
            className={cx(
              "absolute inset-0 -z-10",
              theme === "inverse" && "bg-brand-band/88",
              theme === "muted" && "bg-paper-2/94",
              theme === "default" && "bg-paper/94",
            )}
          />
        </>
      ) : null}

      {bleed ? children : <Container>{children}</Container>}
    </section>
  );
}
