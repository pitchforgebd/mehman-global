import NextLink from "next/link";

import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * Blog pagination — docs/08 section A1 requires plain <a> next/prev links so
 * crawlers can follow them, not JS-only buttons.
 */
export function Pagination({
  page,
  totalPages,
  hrefFor,
  className,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
  className?: string | undefined;
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1,
  );

  return (
    <nav
      aria-label="Pagination"
      className={cx("flex flex-wrap items-center justify-center gap-1", className)}
    >
      {page > 1 ? (
        <NextLink
          href={hrefFor(page - 1)}
          rel="prev"
          className="flex h-10 items-center gap-1 rounded-sm px-2 text-sm text-ink-2 transition-colors duration-(--dur-fast) hover:text-brand sm:px-3"
        >
          <Icon name="arrowLeft" size="sm" decorative />
          <span className="hidden sm:inline">Previous</span>
          <span className="sr-only sm:hidden">Previous page</span>
        </NextLink>
      ) : null}

      <ol className="flex items-center gap-1">
        {pages.map((p, index) => {
          const gap = index > 0 && p - (pages[index - 1] ?? 0) > 1;
          return (
            <li key={p} className="flex items-center gap-1">
              {gap ? <span className="px-1 text-ink-3">&hellip;</span> : null}
              {p === page ? (
                <span
                  aria-current="page"
                  className="tabular flex h-10 min-w-10 items-center justify-center rounded-sm bg-ink px-3 text-sm text-paper"
                >
                  {p}
                </span>
              ) : (
                <NextLink
                  href={hrefFor(p)}
                  className="tabular flex h-10 min-w-10 items-center justify-center rounded-sm border border-rule px-3 text-sm text-ink-2 transition-colors duration-(--dur-fast) hover:border-brand hover:text-brand"
                >
                  {p}
                </NextLink>
              )}
            </li>
          );
        })}
      </ol>

      {page < totalPages ? (
        <NextLink
          href={hrefFor(page + 1)}
          rel="next"
          className="flex h-10 items-center gap-1 rounded-sm px-2 text-sm text-ink-2 transition-colors duration-(--dur-fast) hover:text-brand sm:px-3"
        >
          <span className="hidden sm:inline">Next</span>
          <span className="sr-only sm:hidden">Next page</span>
          <Icon name="arrowRight" size="sm" decorative />
        </NextLink>
      ) : null}
    </nav>
  );
}
