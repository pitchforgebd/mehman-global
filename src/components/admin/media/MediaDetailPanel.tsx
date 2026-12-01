"use client";

import { useState, useTransition } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";

import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Icon } from "@/icons/Icon";
import { removeMedia, saveMediaMeta } from "@/actions/media";

/**
 * The detail drawer — docs/06 section 3.
 *
 * A column beside the grid rather than a modal, and that is a deliberate
 * choice about how the library is used: an editor writing alt text works
 * through several files in a row, and a modal would have to be dismissed and
 * reopened between each one. It is opened by `?id=` in the URL, so the
 * selection survives a reload and a particular file can be linked to.
 *
 * The shape of the row is declared here rather than imported from the
 * repository. The panel needs eleven fields, and taking `MediaRow` would pull
 * the Prisma enum types into a client component to describe columns this form
 * never shows.
 */
export type MediaDetail = {
  readonly id: string;
  readonly kind: "IMAGE" | "SVG" | "DOCUMENT";
  /** Base URL for an image, the file itself for an SVG or a PDF. */
  readonly src: string;
  /** A real file to show in the preview, or null when there is nothing to show. */
  readonly previewSrc: string | null;
  readonly originalName: string;
  readonly mime: string;
  readonly sizeBytes: number;
  readonly width: number | null;
  readonly height: number | null;
  readonly variantWidths: readonly number[];
  readonly alt: string | null;
  readonly caption: string | null;
  readonly folder: string;
  readonly createdAt: Date;
  readonly uploadedByName: string | null;
};

export function MediaDetailPanel({
  media,
  folders,
  canEdit,
  canDelete,
  closeHref,
}: {
  media: MediaDetail;
  folders: readonly string[];
  canEdit: boolean;
  canDelete: boolean;
  /** The same list without `?id=`, so closing does not lose the filters. */
  closeHref: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [confirming, setConfirming] = useState(false);
  // Set when a delete was refused because a post still uses the file. The
  // second button then offers the forced delete docs/06 section 3 allows.
  const [blocked, setBlocked] = useState(false);

  const folderOptions = folders.includes(media.folder) ? folders : [media.folder, ...folders];

  function save(form: FormData): void {
    startTransition(async () => {
      const result = await saveMediaMeta({
        id: media.id,
        alt: text(form, "alt"),
        caption: text(form, "caption"),
        folder: text(form, "folder") || media.folder,
      });

      if (!result.ok) {
        setNotice({ tone: "error", text: result.error });
        return;
      }
      setNotice({ tone: "ok", text: "Saved." });
      router.refresh();
    });
  }

  function destroy(force: boolean): void {
    startTransition(async () => {
      const result = await removeMedia({ id: media.id, force });
      if (!result.ok) {
        setBlocked(true);
        setConfirming(false);
        setNotice({ tone: "error", text: result.error });
        return;
      }
      setConfirming(false);
      router.push(closeHref, { scroll: false });
      router.refresh();
    });
  }

  return (
    <aside
      aria-label={`Details for ${media.originalName}`}
      className="flex flex-col gap-5 rounded-md border border-rule bg-paper p-4"
    >
      <header className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-base font-medium wrap-break-word text-ink">
          {media.originalName}
        </h2>
        <NextLink
          href={closeHref}
          scroll={false}
          className="-m-1 rounded-xs p-1 text-ink-3 transition-colors duration-(--dur-fast) hover:text-ink"
        >
          <Icon name="close" size="md" label="Close details" />
        </NextLink>
      </header>

      <Preview media={media} />

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <Detail label="Type">{media.mime}</Detail>
        <Detail label="Size">{kilobytes(media.sizeBytes)}</Detail>
        {media.width && media.height ? (
          <Detail label="Dimensions">
            {media.width} × {media.height}
          </Detail>
        ) : null}
        {media.variantWidths.length > 0 ? (
          <Detail label="Widths">{media.variantWidths.join(", ")}</Detail>
        ) : null}
        <Detail label="Uploaded">
          <time dateTime={media.createdAt.toISOString()}>
            {media.createdAt.toISOString().slice(0, 10)}
          </time>
          {media.uploadedByName ? ` by ${media.uploadedByName}` : ""}
        </Detail>
      </dl>

      {notice ? (
        <p
          role="alert"
          className={notice.tone === "ok" ? "text-sm text-success" : "text-sm text-danger"}
        >
          {notice.text}
        </p>
      ) : null}

      {canEdit ? (
        /* The field ids are prefixed because the filter form above is on the
           same page and has a folder select of its own: two elements with
           `id="folder"` would give both `<label for="folder">` the first one,
           and clicking the panel's label would focus the filter. */
        <form action={save} className="flex flex-col gap-4">
          <Field
            id="detail-alt"
            label="Alt text"
            help="What the picture shows, for a reader who cannot see it. Leave empty only for decoration."
          >
            {(props) => (
              <Input {...props} name="alt" defaultValue={media.alt ?? ""} maxLength={200} />
            )}
          </Field>

          <Field
            id="detail-caption"
            label="Caption"
            help="Shown under the image where a section uses one."
          >
            {(props) => (
              <Textarea
                {...props}
                name="caption"
                rows={2}
                defaultValue={media.caption ?? ""}
                maxLength={300}
              />
            )}
          </Field>

          <Field id="detail-folder" label="Folder">
            {(props) => (
              <Select {...props} name="folder" defaultValue={media.folder}>
                {folderOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="sm" disabled={pending} icon="check">
              {pending ? "Saving…" : "Save details"}
            </Button>
            <CopyUrlButton src={media.src} kind={media.kind} onDone={setNotice} />
          </div>
        </form>
      ) : null}

      <footer className="flex flex-wrap items-center gap-3 border-t border-rule pt-4">
        {media.previewSrc ? (
          <ButtonLink
            href={media.previewSrc}
            variant="secondary"
            size="sm"
            icon="download"
            newTab
            download
          >
            Download
          </ButtonLink>
        ) : null}

        {canDelete ? (
          <Button
            variant="ghost"
            size="sm"
            icon="trash"
            iconPosition="start"
            disabled={pending}
            onClick={() => setConfirming(true)}
            className="text-danger hover:bg-danger/10 hover:text-danger"
          >
            Delete
          </Button>
        ) : null}

        {blocked && canDelete ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => destroy(true)}
            className="text-danger hover:bg-danger/10 hover:text-danger"
          >
            Delete anyway
          </Button>
        ) : null}
      </footer>

      {/* Naming the file in the question, per docs/06 section 4 — a confirm
          dialog that only says "are you sure?" is a dialog people click
          through without reading. */}
      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete this file?"
        description={`${media.originalName} and every stored width of it will be removed. Pages already using it will show a broken image.`}
        size="sm"
        footer={
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
            <Button
              disabled={pending}
              onClick={() => destroy(false)}
              className="bg-danger text-paper hover:bg-danger/90"
            >
              {pending ? "Deleting…" : "Delete"}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-ink-2">
          This cannot be undone. If a blog post uses it as a cover image the delete is refused and
          names the post.
        </p>
      </Dialog>
    </aside>
  );
}

function Preview({ media }: { media: MediaDetail }) {
  if (!media.previewSrc) {
    return (
      <div className="flex h-32 items-center justify-center rounded-sm border border-rule bg-paper-2 text-ink-3">
        <Icon name="pdf" size="lg" decorative />
      </div>
    );
  }

  if (media.kind === "DOCUMENT") {
    return (
      <div className="flex items-center gap-3 rounded-sm border border-rule bg-paper-2 px-4 py-6">
        <Icon name="pdf" size="lg" decorative className="text-ink-3" />
        <span className="text-sm text-ink-2">PDF, stored as uploaded</span>
      </div>
    );
  }

  return (
    /* A plain <img> and not next/image: the preview is one fixed size behind a
       permission check, so there is nothing for a loader to choose between,
       and next/image here would add a client boundary for no benefit. */
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={media.previewSrc}
      alt=""
      className="max-h-56 w-full rounded-sm bg-paper-2 object-contain"
    />
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-ink-3">{label}</dt>
      <dd className="min-w-0 wrap-break-word text-ink-2">{children}</dd>
    </>
  );
}

/**
 * Copy the public URL — docs/11 section 5.
 *
 * For an image the useful thing to copy is the base path without a width,
 * because that is what a section stores and what the loader appends to.
 */
function CopyUrlButton({
  src,
  kind,
  onDone,
}: {
  src: string;
  kind: MediaDetail["kind"];
  onDone: (notice: { tone: "ok" | "error"; text: string }) => void;
}) {
  return (
    <Button
      variant="secondary"
      size="sm"
      icon="copy"
      iconPosition="start"
      onClick={() => {
        const url = new URL(src, window.location.origin).toString();
        navigator.clipboard.writeText(url).then(
          () =>
            onDone({
              tone: "ok",
              text:
                kind === "IMAGE"
                  ? "Base URL copied. The width and .webp are added when it is rendered."
                  : "URL copied.",
            }),
          () => onDone({ tone: "error", text: "This browser would not let us copy it." }),
        );
      }}
    >
      Copy URL
    </Button>
  );
}

/**
 * One field out of a `FormData`, as a string.
 *
 * `FormData.get` returns `string | File | null`, and a `File` stringifies to
 * `[object File]` — so this is not defensive clutter, it is the difference
 * between an alt text and a word nobody meant to store.
 */
function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

function kilobytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
