import { Container } from "@/components/ui/Container";
import { cx } from "@/lib/cx";
import type { SectionProps } from "@/sections/render-props";

/**
 * Breathing room, or a rule — docs/04 section 3.
 *
 * Decorative by definition, so it is `aria-hidden` and carries no heading: it
 * exists so an editor can separate two sections without reaching for an empty
 * text block, which is what they would otherwise do.
 */
const HEIGHT = { small: "h-8 md:h-10", medium: "h-14 md:h-20", large: "h-24 md:h-32" } as const;

export function SpacerDividerSection({ section }: SectionProps<"spacer-divider">) {
  const height = HEIGHT[section.data.size];

  if (section.variant === "space") {
    return <div aria-hidden="true" className={height} id={section.anchor} />;
  }

  return (
    <div aria-hidden="true" id={section.anchor} className={cx("flex items-center", height)}>
      <Container>
        <hr
          className={cx(
            "border-t",
            section.theme === "inverse" ? "border-paper/15" : "border-rule",
          )}
        />
      </Container>
    </div>
  );
}
