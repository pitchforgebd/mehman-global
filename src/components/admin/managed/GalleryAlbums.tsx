"use client";

import { useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";

import { addAlbum, removeAlbum, saveAlbum, saveAlbumOrder } from "@/actions/gallery";
import {
  FormButtons,
  FormError,
  HiddenPill,
  Thumb,
  firstError,
} from "@/components/admin/managed/FormParts";
import { ManagedRows } from "@/components/admin/managed/ManagedRows";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { settled, type FieldErrors } from "@/lib/result";
import type { AlbumRow } from "@/server/repositories/managed-admin";

/**
 * `/admin/gallery` — the albums. An album is a titled set of photographs; the
 * public gallery shows each under its own heading. Images are managed on the
 * album's own screen.
 */
export function GalleryAlbums({
  albums,
  canEdit,
}: {
  albums: readonly AlbumRow[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | undefined>(undefined);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await settled(() => addAlbum({ title }));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors);
      return;
    }
    toast("Album created. Add its photographs next.");
    setCreating(false);
    setTitle("");
    router.push(`/admin/gallery/${result.data.id}`);
  }

  return (
    <div className="flex flex-col gap-4">
      {canEdit ? (
        <div>
          <Button type="button" icon="plus" iconPosition="start" onClick={() => setCreating(true)}>
            New album
          </Button>
        </div>
      ) : null}

      <ManagedRows
        rows={albums}
        label="Albums, in display order"
        canEdit={canEdit}
        nameOf={(row) => row.title}
        editTitle="Edit album"
        onReorder={(ids) => saveAlbumOrder({ ids })}
        onDelete={(id) => removeAlbum({ id })}
        summary={(row) => (
          <NextLink
            href={`/admin/gallery/${row.id}`}
            className="flex min-w-0 items-center gap-3 rounded-xs focus-visible:outline-offset-2"
          >
            <Thumb src={row.coverSrc} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium text-ink">{row.title}</span>
              <span className="text-xs text-ink-3">
                {row.imageCount} {row.imageCount === 1 ? "photo" : "photos"} · address: {row.slug}
              </span>
            </span>
            {row.isVisible ? null : <HiddenPill />}
          </NextLink>
        )}
        editor={(row, done) => <AlbumForm row={row} done={done} />}
      />

      <Dialog
        open={creating}
        onClose={() => setCreating(false)}
        title="New album"
        description="A heading on the gallery page, with its photographs underneath."
        size="sm"
      >
        <form onSubmit={(event) => void create(event)} className="flex flex-col gap-6">
          <FormError message={error} />
          <Field
            id="album-title"
            label="Album title"
            required
            error={firstError(fieldErrors, "title")}
          >
            {(props) => (
              <Input
                {...props}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                autoComplete="off"
                maxLength={120}
                placeholder="Client visits"
              />
            )}
          </Field>
          <FormButtons
            pending={pending}
            submitLabel="Create album"
            onCancel={() => setCreating(false)}
          />
        </form>
      </Dialog>
    </div>
  );
}

function AlbumForm({ row, done }: { row: AlbumRow; done: () => void }) {
  const toast = useToast();
  const [title, setTitle] = useState(row.title);
  const [isVisible, setIsVisible] = useState(row.isVisible);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | undefined>(undefined);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await settled(() => saveAlbum({ id: row.id, title, isVisible }));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors);
      return;
    }
    toast("Album saved.");
    done();
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-6">
      <FormError message={error} />
      <Field
        id={`album-title-${row.id}`}
        label="Album title"
        required
        error={firstError(fieldErrors, "title")}
      >
        {(props) => (
          <Input
            {...props}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
          />
        )}
      </Field>
      <Checkbox
        id={`album-visible-${row.id}`}
        label="Show this album on the website"
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />
      <FormButtons pending={pending} submitLabel="Save album" />
    </form>
  );
}
