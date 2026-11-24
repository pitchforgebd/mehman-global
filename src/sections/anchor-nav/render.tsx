import { Container } from "@/components/ui/Container";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { SectionProps } from "@/sections/render-props";

/**
 * Jump links to sections further down the same page — docs/03 section 3.3.
 *
 * A real `<nav>` with a label, so it is a landmark a screen-reader user can
 * skip to rather than a row of anonymous links. Each anchor must match a
 * section on the page; the fixtures test asserts that, because a jump link to
 * nothing is the same defect as `href="#"`.
 */
export function AnchorNavSection({ section }: SectionProps<"anchor-nav">) {
  const inverse = section.theme === "inverse";

  return (
    <nav
      aria-label="On this page"
      id={section.anchor}
      className={cx(
        "border-y",
        inverse ? "border-paper/15 bg-brand-band" : "border-rule bg-paper-2",
      )}
      {...(inverse ? { "data-theme": "inverse" } : {})}
    >
      <Container>
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
          {section.data.links.map((item) => (
            <li key={item.anchor}>
              <a
                href={`#${item.anchor}`}
                className={cx(
                  "inline-flex items-center gap-1.5 text-sm font-medium",
                  "underline-offset-4 hover:underline",
                  inverse ? "text-paper" : "text-ink-2 hover:text-ink",
                )}
              >
                <Icon name="caretDown" size="sm" decorative className="text-brand" />
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </Container>
    </nav>
  );
}
