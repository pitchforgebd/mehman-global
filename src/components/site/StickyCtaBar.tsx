import { ButtonLink } from "@/components/ui/Button";
import type { SiteNav } from "@/components/site/nav-data";
import { popupProps } from "@/lib/popup-props";

/**
 * docs/03 section 2 — mobile-only sticky bar with the two submission CTAs.
 *
 * A server component with no JS: visibility is CSS, and the footer gets bottom
 * padding so the bar never covers the last line of the page. On a hero page it
 * appears once the hero, which carries the same two buttons, has scrolled by
 * (globals.css, D-162).
 */
export function StickyCtaBar({ ctas }: { ctas: SiteNav["ctas"] }) {
  return (
    <div
      data-sticky-cta
      className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-paper/95 backdrop-blur-[2px] lg:hidden"
    >
      <div className="flex items-center gap-2 px-4 py-3">
        <ButtonLink href={ctas.primary.href} size="sm" block {...popupProps(ctas.primary)}>
          {ctas.primary.label}
        </ButtonLink>
        <ButtonLink
          href={ctas.secondary.href}
          variant="secondary"
          size="sm"
          block
          {...popupProps(ctas.secondary)}
        >
          {ctas.secondary.label}
        </ButtonLink>
      </div>
    </div>
  );
}
