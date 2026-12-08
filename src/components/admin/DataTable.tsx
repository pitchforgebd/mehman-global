import NextLink from "next/link";

import { EmptyState } from "@/components/admin/Shell";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * The admin table — docs/06 section 4, docs/09 section 10.
 *
 * **A server component with no client JavaScript at all.** docs/06 section 5
 * names TanStack Table, and it was installed and then removed: its value is in
 * the client-side row models — sorting, filtering, pagination computed in the
 * browser — and this admin does none of that. The server sorts, filters and
 * paginates, because a list of two thousand media files is not going to the
 * browser to be sorted there.
 *
 * What is left once those models are gone is a `<table>` whose headers are
 * links. That is smaller than the library, it makes every list URL shareable
 * exactly as docs/06 section 4 requires, and it works with the keyboard and
 * with no JavaScript because a link already does. The trade-off is recorded in
 * D-104.
 *
 * 40px rows and hairline rules, per docs/09 section 10: dense, because an
 * admin is read in columns and scanned, not browsed.
 */
export type Column<Row> = {
  /** Stable id, also the `?sort=` value when `sortable`. */
  readonly id: string;
  readonly header: string;
  readonly cell: (row: Row) => React.ReactNode;
  /** Numbers and dates read right; everything else reads left. */
  readonly align?: "start" | "end";
  readonly sortable?: boolean;
  /** Hidden below `md`, for columns that are context rather than content. */
  readonly secondary?: boolean;
  readonly width?: string;
};

export type SortState = { readonly id: string; readonly direction: "asc" | "desc" };

export function DataTable<Row>({
  columns,
  rows,
  rowKey,
  sort,
  /** Builds the href for a sort toggle; omit to disable sorting entirely. */
  sortHref,
  caption,
  empty,
}: {
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  sort?: SortState | undefined;
  sortHref?: ((next: SortState) => string) | undefined;
  /** Describes the table for a screen reader; visually hidden. */
  caption: string;
  empty: { title: string; description: string; action?: React.ReactNode };
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title={empty.title}
        description={empty.description}
        {...(empty.action ? { action: empty.action } : {})}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-rule bg-paper shadow-(--shadow-card)">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>

        <thead>
          <tr className="border-b border-rule">
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                style={column.width ? { width: column.width } : undefined}
                className={cx(
                  "h-10 px-3 text-label font-medium whitespace-nowrap text-ink-2",
                  column.align === "end" ? "text-end" : "text-start",
                  column.secondary && "hidden md:table-cell",
                )}
                // The sorted column is announced, not only arrowed.
                {...(sort?.id === column.id
                  ? {
                      "aria-sort":
                        sort.direction === "asc" ? ("ascending" as const) : ("descending" as const),
                    }
                  : {})}
              >
                {column.sortable && sortHref ? (
                  <SortLink column={column} sort={sort} sortHref={sortHref} />
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-rule last:border-b-0 hover:bg-paper-2">
              {columns.map((column) => (
                <td
                  key={column.id}
                  className={cx(
                    "h-10 px-3 text-ink",
                    column.align === "end" ? "text-end tabular-nums" : "text-start",
                    column.secondary && "hidden md:table-cell",
                  )}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SortLink<Row>({
  column,
  sort,
  sortHref,
}: {
  column: Column<Row>;
  sort: SortState | undefined;
  sortHref: (next: SortState) => string;
}) {
  const active = sort?.id === column.id;
  // Clicking the sorted column reverses it; clicking another starts ascending.
  const direction: SortState["direction"] =
    active && sort?.direction === "asc" ? "desc" : active ? "asc" : "asc";

  return (
    <NextLink
      href={sortHref({ id: column.id, direction })}
      className={cx(
        "inline-flex items-center gap-1 rounded-xs transition-colors duration-(--dur-fast) hover:text-ink",
        active && "text-ink",
      )}
    >
      {column.header}
      {active ? (
        <Icon name={sort?.direction === "asc" ? "caretUp" : "caretDown"} size="sm" decorative />
      ) : null}
    </NextLink>
  );
}
