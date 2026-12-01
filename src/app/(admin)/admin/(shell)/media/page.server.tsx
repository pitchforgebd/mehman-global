import type { Metadata } from "next";
import NextLink from "next/link";

import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { Field, Input, Select } from "@/components/ui/Field";
import { MediaDetailPanel } from "@/components/admin/media/MediaDetailPanel";
import { MediaGrid, previewOf, thumbnailOf } from "@/components/admin/media/MediaGrid";
import { MediaUploader } from "@/components/admin/media/MediaUploader";
import { PageHeader, RelativeTime, StatusPill } from "@/components/admin/Shell";
import { Pagination } from "@/components/ui/Pagination";
import { SOURCE_MAX_BYTES } from "@/server/services/media";
import { can } from "@/server/rbac/roles";
import { countMissingAlt, getMedia, listFolders, listMedia } from "@/server/repositories/media";
import { cx } from "@/lib/cx";
import { requireScreen } from "@/server/auth/guards";
import type { MediaKind } from "@/generated/prisma/client";
import type { MediaRow } from "@/server/repositories/media";

export const instant = false;

export const metadata: Metadata = { title: "Media" };

/**
 * The media library — docs/06 section 3, docs/11 section 5.
 *
 * Everything except the dropzone and the detail form is a server component
 * with no JavaScript: the filters are a GET form, the grid and list are
 * anchors, paging is links, and the selected file is `?id=` in the URL. That
 * is not minimalism for its own sake — it is what makes every view of this
 * screen a URL somebody can send, which docs/06 section 4 asks for, and it is
 * why a library of two thousand files does not become a client-side table.
 *
 * `?view=` switches grid and list. Both are kept because they answer different
 * questions: the grid is for finding a photograph you would recognise, the
 * list is for auditing what has no alt text and what is taking up the disk.
 */
const PER_PAGE_GRID = 48;
const PER_PAGE_LIST = 25;

const KINDS: { value: MediaKind; label: string }[] = [
  { value: "IMAGE", label: "Images" },
  { value: "SVG", label: "SVG" },
  { value: "DOCUMENT", label: "PDFs" },
];

type Search = {
  view?: string;
  page?: string;
  q?: string;
  kind?: string;
  folder?: string;
  alt?: string;
  id?: string;
};

export default async function MediaPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireScreen("media:view");
  const params = await searchParams;

  const view = params.view === "list" ? "list" : "grid";
  const perPage = view === "list" ? PER_PAGE_LIST : PER_PAGE_GRID;
  const page = Number.parseInt(params.page ?? "1", 10);
  const kind = KINDS.find((entry) => entry.value === params.kind)?.value;
  const missingAlt = params.alt === "missing";

  const [folders, missingAltTotal, result] = await Promise.all([
    listFolders(),
    countMissingAlt(),
    listMedia({
      page: Number.isNaN(page) ? 1 : page,
      perPage,
      ...(params.q ? { q: params.q } : {}),
      ...(kind ? { kind } : {}),
      ...(params.folder ? { folder: params.folder } : {}),
      ...(missingAlt ? { missingAlt: true } : {}),
    }),
  ]);

  // The selected row is usually on the page already. It is fetched only when
  // it is not — straight after an upload, or when somebody opens a link to a
  // file that the current filters exclude.
  const selected = params.id
    ? (result.rows.find((row) => row.id === params.id) ?? (await getMedia(params.id)))
    : null;

  const canUpload = can(user, "media:upload");
  const canUploadSvg = can(user, "media:upload_svg");
  const canDelete = can(user, "media:delete");

  const query = (next: Record<string, string | undefined>): string => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, ...next })) {
      if (value) search.set(key, value);
    }
    const text = search.toString();
    return text ? `/admin/media?${text}` : "/admin/media";
  };

  return (
    <>
      <PageHeader
        title="Media"
        description={describe(result.total, missingAltTotal)}
        actions={
          <div className="flex items-center gap-1 rounded-sm border border-rule p-0.5">
            <ViewTab href={query({ view: "grid", page: undefined })} current={view === "grid"}>
              Grid
            </ViewTab>
            <ViewTab href={query({ view: "list", page: undefined })} current={view === "list"}>
              List
            </ViewTab>
          </div>
        }
      />

      {canUpload ? (
        <div className="mb-6">
          <MediaUploader
            canUploadSvg={canUploadSvg}
            maxSourceBytes={SOURCE_MAX_BYTES}
            {...(params.folder ? { folder: params.folder } : {})}
          />
        </div>
      ) : null}

      <form method="get" className="mb-6 flex flex-wrap items-end gap-4">
        {/* Carried through the filter form, so filtering does not throw the
            reader back to the grid or lose the open file. */}
        <input type="hidden" name="view" value={view} />
        {params.id ? <input type="hidden" name="id" value={params.id} /> : null}

        <Field id="q" label="Search" className="w-56">
          {(props) => (
            <Input
              {...props}
              name="q"
              type="search"
              defaultValue={params.q ?? ""}
              placeholder="File name or alt text"
            />
          )}
        </Field>

        <Field id="folder" label="Folder" className="w-44">
          {(props) => (
            <Select {...props} name="folder" defaultValue={params.folder ?? ""}>
              <option value="">All folders</option>
              {folders.map((entry) => (
                <option key={entry.folder} value={entry.folder}>
                  {entry.folder} ({entry.count})
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field id="kind" label="Type" className="w-40">
          {(props) => (
            <Select {...props} name="kind" defaultValue={params.kind ?? ""}>
              <option value="">All types</option>
              {KINDS.map((entry) => (
                <option key={entry.value} value={entry.value}>
                  {entry.label}
                </option>
              ))}
            </Select>
          )}
        </Field>

        {/* "Alt", not "Alt text": the detail panel's own field is labelled
            "Alt text" and the two are on screen together, so a reader — and a
            test — needs them to be different things. */}
        <Field id="alt-filter" label="Alt" className="w-44">
          {(props) => (
            <Select {...props} name="alt" defaultValue={params.alt ?? ""}>
              <option value="">Any</option>
              <option value="missing">Missing ({missingAltTotal})</option>
            </Select>
          )}
        </Field>

        <Button type="submit" variant="secondary" icon="filter" iconPosition="start">
          Filter
        </Button>
      </form>

      <div
        className={cx(
          "grid items-start gap-6",
          selected ? "lg:grid-cols-[minmax(0,1fr)_22rem]" : "grid-cols-1",
        )}
      >
        <div className="min-w-0">
          {result.rows.length === 0 ? (
            <EmptyLibrary filtered={Boolean(params.q || params.folder || kind || missingAlt)} />
          ) : view === "grid" ? (
            <MediaGrid
              rows={result.rows}
              hrefFor={(id) => query({ id })}
              {...(selected ? { selectedId: selected.id } : {})}
            />
          ) : (
            <DataTable
              columns={listColumns((id) => query({ id }))}
              rows={result.rows}
              rowKey={(row) => row.id}
              caption="Media files, newest first"
              empty={{
                title: "Nothing matches those filters",
                description: "Widen the search or clear the filters.",
                action: (
                  <ButtonLink href="/admin/media" variant="secondary">
                    Clear filters
                  </ButtonLink>
                ),
              }}
            />
          )}

          {result.totalPages > 1 ? (
            <div className="mt-6">
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                hrefFor={(next) => query({ page: String(next) })}
              />
            </div>
          ) : null}
        </div>

        {selected ? (
          <MediaDetailPanel
            media={{
              id: selected.id,
              kind: selected.kind,
              src: selected.src,
              previewSrc: previewOf(selected),
              originalName: selected.originalName,
              mime: selected.mime,
              sizeBytes: selected.sizeBytes,
              width: selected.width,
              height: selected.height,
              variantWidths: selected.variants.map((variant) => variant.w),
              alt: selected.alt,
              caption: selected.caption,
              folder: selected.folder,
              createdAt: selected.createdAt,
              uploadedByName: selected.uploadedBy?.name ?? null,
            }}
            folders={folders.map((entry) => entry.folder)}
            canEdit={canUpload}
            canDelete={canDelete}
            closeHref={query({ id: undefined })}
          />
        ) : null}
      </div>
    </>
  );
}

function describe(total: number, missingAlt: number): string {
  const files = `${total.toLocaleString("en-GB")} file${total === 1 ? "" : "s"}`;
  if (missingAlt === 0) return `${files}. Every image has alt text.`;
  return `${files}. ${missingAlt} image${missingAlt === 1 ? " has" : "s have"} no alt text and cannot be placed in a section that requires one.`;
}

function ViewTab({
  href,
  current,
  children,
}: {
  href: string;
  current: boolean;
  children: React.ReactNode;
}) {
  return (
    <NextLink
      href={href}
      aria-current={current ? "page" : undefined}
      className={cx(
        "rounded-xs px-3 py-1.5 text-sm transition-colors duration-(--dur-fast)",
        current ? "bg-paper-2 text-ink" : "text-ink-2 hover:text-ink",
      )}
    >
      {children}
    </NextLink>
  );
}

function EmptyLibrary({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-rule bg-paper px-6 py-12 text-center">
      <p className="text-base font-medium text-ink">
        {filtered ? "Nothing matches those filters" : "The library is empty"}
      </p>
      <p className="measure text-sm text-ink-2">
        {filtered
          ? "Widen the search, or clear the filters to see everything."
          : "Drop a photograph above to start. It is resized in this browser before it is sent, so nothing large is uploaded twice."}
      </p>
      {filtered ? (
        <ButtonLink href="/admin/media" variant="secondary">
          Clear filters
        </ButtonLink>
      ) : null}
    </div>
  );
}

function listColumns(hrefFor: (id: string) => string): Column<MediaRow>[] {
  return [
    {
      id: "thumb",
      header: "",
      width: "4rem",
      cell: (row) => {
        const thumb = thumbnailOf(row);
        return thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-9 w-12 rounded-xs bg-paper-2 object-contain"
          />
        ) : (
          <span className="text-label text-ink-3">PDF</span>
        );
      },
    },
    {
      id: "name",
      header: "File",
      cell: (row) => (
        <NextLink
          href={hrefFor(row.id)}
          scroll={false}
          className="rounded-xs text-ink underline-offset-4 hover:underline"
        >
          {row.originalName}
        </NextLink>
      ),
    },
    {
      id: "alt",
      header: "Alt text",
      width: "12rem",
      cell: (row) =>
        row.alt ? (
          <span className="line-clamp-1 text-ink-2">{row.alt}</span>
        ) : row.kind === "IMAGE" ? (
          <StatusPill tone="warning">Missing</StatusPill>
        ) : (
          <span className="text-ink-3">—</span>
        ),
    },
    {
      id: "dimensions",
      header: "Size",
      secondary: true,
      width: "9rem",
      align: "end",
      cell: (row) => (
        <span className="text-ink-3">
          {row.width && row.height ? `${row.width} × ${row.height}` : row.mime.split("/")[1]}
        </span>
      ),
    },
    {
      id: "bytes",
      header: "Stored",
      secondary: true,
      width: "6rem",
      align: "end",
      cell: (row) => <span className="text-ink-3">{Math.round(row.sizeBytes / 1024)} KB</span>,
    },
    {
      id: "folder",
      header: "Folder",
      secondary: true,
      width: "8rem",
      cell: (row) => <span className="text-ink-3">{row.folder}</span>,
    },
    {
      id: "createdAt",
      header: "Uploaded",
      secondary: true,
      width: "9rem",
      cell: (row) => <RelativeTime value={row.createdAt} className="text-ink-3" />,
    },
  ];
}
