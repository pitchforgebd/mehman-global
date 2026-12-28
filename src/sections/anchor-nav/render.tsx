import { Container } from "@/components/ui/Container";
import { chip } from "@/components/site/chip";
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
      className={inverse ? "bg-brand-band" : "bg-paper-2"}
      {...(inverse ? { "data-theme": "inverse" } : {})}
    >
      <Container>
        <ul className="flex flex-wrap gap-2.5 py-6">
          {section.data.links.map((item) => (
            <li key={item.anchor}>
              <a href={`#${item.anchor}`} className={chip(false)}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </Container>
    </nav>
  );
}
