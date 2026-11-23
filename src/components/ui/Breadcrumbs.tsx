import NextLink from "next/link";

import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

export type Crumb = { label: string; href?: string };

/**
 * docs/08 section A4 — every non-home page carries a breadcrumb trail, and the
 * matching BreadcrumbList JSON-LD is emitted alongside it in Phase 3.
 * The current page is marked with aria-current and is not a link.
 */
export function Breadcrumbs({
  items,
  className,
}: {
  items: Crumb[];
  className?: string | undefined;
}) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-label text-ink-3">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-2">
              {item.href && !isLast ? (
                <NextLink
                  href={item.href}
                  className="transition-colors duration-(--dur-fast) hover:text-brand"
                >
                  {item.label}
                </NextLink>
              ) : (
                <span
                  className={cx(isLast && "text-ink-2")}
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}
              {!isLast ? (
                <Icon name="caretRight" size="sm" decorative className="text-rule" />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
