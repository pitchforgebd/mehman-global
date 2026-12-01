import NextLink from "next/link";

import { Icon } from "@/icons/Icon";
import { StatusPill } from "@/components/admin/Shell";
import { cx } from "@/lib/cx";
import type { MediaRow } from "@/server/repositories/media";

/**
 * The grid view — docs/06 section 3.
 *
 * A server component with no client JavaScript, for the same reason
 * `DataTable` is one (D-104): selecting a file is a link that sets `?id=`, so
 * the browser does the work, the selection is in the URL and the whole screen
 * keeps working with the keyboard and before hydration. A grid with click
 * handlers and local selection state would be a client bundle whose only job
 * is to do what an anchor already does.
 *
 * The thumbnail is the smallest stored width, loaded directly. That is between
 * 10 and 40 KB per tile, which is why it is the smallest one and not the
 * display size: a page of forty-eight tiles asking for the 1280 variant is
 * twelve megabytes of nothing.
 */
export function MediaGrid({
  rows,
  hrefFor,
  selectedId,
}: {
  rows: readonly MediaRow[];
  hrefFor: (id: string) => string;
  selectedId?: string | undefined;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {rows.map((row) => {
        const thumb = thumbnailOf(row);
        const selected = row.id === selectedId;
        const needsAlt = row.kind === "IMAGE" && !row.alt;

        return (
          <li key={row.id}>
            <NextLink
              href={hrefFor(row.id)}
              scroll={false}
              aria-current={selected ? "true" : undefined}
              className={cx(
                "flex h-full flex-col overflow-hidden rounded-md border bg-paper",
                "transition-colors duration-(--dur-fast)",
                selected ? "border-brand" : "border-rule hover:border-ink/35",
              )}
            >
              <div className="flex aspect-4/3 items-center justify-center bg-paper-2">
                {thumb ? (
                  /* A plain <img>: these are fixed, tiny, behind a permission
                     check and never the LCP of a public page, so next/image
                     would only add a loader and a client boundary. */
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumb}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Icon name="pdf" size="lg" decorative className="text-ink-3" />
                )}
              </div>

              <div className="flex flex-1 flex-col gap-1 px-3 py-2">
                <span className="truncate text-sm text-ink" title={row.originalName}>
                  {row.originalName}
                </span>
                <span className="text-label text-ink-3">
                  {row.width && row.height ? `${row.width} × ${row.height}` : row.mime}
                </span>
                {needsAlt ? (
                  <span className="mt-1">
                    <StatusPill tone="warning">No alt text</StatusPill>
                  </span>
                ) : null}
              </div>
            </NextLink>
          </li>
        );
      })}
    </ul>
  );
}

/** The smallest stored width, or the file itself for an SVG. Null for a PDF. */
export function thumbnailOf(row: MediaRow): string | null {
  if (row.kind === "DOCUMENT") return null;
  const smallest = row.variants[0];
  if (smallest) return `/media/${smallest.file}`;
  // An SVG has no variants: it is one file and it scales by itself.
  return row.kind === "SVG" ? row.src : null;
}

/** The largest stored width, for the detail panel's preview. */
export function previewOf(row: MediaRow): string | null {
  if (row.kind === "DOCUMENT" || row.kind === "SVG") return row.src;
  const largest = row.variants[row.variants.length - 1];
  return largest ? `/media/${largest.file}` : null;
}
