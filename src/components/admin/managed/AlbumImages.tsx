"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  addGalleryImages,
  removeGalleryImage,
  saveGalleryImage,
  saveGalleryImageOrder,
} from "@/actions/gallery";
import { BulkImageUpload } from "@/components/admin/managed/BulkImageUpload";
import {
  FormButtons,
  FormError,
  HiddenPill,
  Thumb,
  firstError,
} from "@/components/admin/managed/FormParts";
import { ManagedRows } from "@/components/admin/managed/ManagedRows";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { settled, type FieldErrors } from "@/lib/result";
import type { GalleryImageRow } from "@/server/repositories/managed-admin";

/**
 * One album's photographs: drop several at once, then reorder, caption, hide
 * or delete them. Alt text defaults to the file's name so every image is
 * valid the moment it is stored; the editor is expected to improve it, and the
 * public gallery shows it to screen readers.
 */
export function AlbumImages({
  albumId,
  images,
  canEdit,
  canUpload,
}: {
  albumId: string;
  images: readonly GalleryImageRow[];
  canEdit: boolean;
  canUpload: boolean;
}) {
  const router = useRouter();
  const toast = useToast();

  return (
    <div className="flex flex-col gap-6">
      {canEdit && canUpload ? (
        <BulkImageUpload
          folder="gallery"
          max={40}
          title="Add photographs"
          onUploaded={async (items) => {
            const result = await settled(() =>
              addGalleryImages({
                albumId,
                items: items.map((item) => ({
                  mediaId: item.mediaId,
                  alt: item.label || "Photograph",
                })),
              }),
            );
            if (!result.ok) {
              toast(result.error, "error");
              return;
            }
            toast(`Added ${result.data.added} photo${result.data.added === 1 ? "" : "s"}.`);
            router.refresh();
          }}
        />
      ) : canEdit ? (
        <p className="text-sm text-ink-3">
          Your account cannot upload files, so photographs cannot be added.
        </p>
      ) : null}

      {images.length === 0 ? (
        <p className="text-sm text-ink-2">No photographs in this album yet.</p>
      ) : (
        <ManagedRows
          rows={images}
          label="Photographs, in display order"
          canEdit={canEdit}
          nameOf={(row) => row.alt}
          editTitle="Edit photograph"
          onReorder={(ids) => saveGalleryImageOrder({ albumId, ids })}
          onDelete={(id) => removeGalleryImage({ id })}
          searchText={(row) => `${row.alt} ${row.caption ?? ""}`}
          summary={(row) => (
            <div className="flex min-w-0 items-center gap-3">
              <Thumb src={row.src} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-ink">{row.alt}</span>
                {row.caption ? (
                  <span className="truncate text-xs text-ink-3">{row.caption}</span>
                ) : null}
              </span>
              {row.showOnHome ? (
                <span className="shrink-0 rounded-sm bg-paper-2 px-2 py-0.5 text-xs text-ink-2">
                  On the home page
                </span>
              ) : null}
              {row.isVisible ? null : <HiddenPill />}
            </div>
          )}
          editor={(row, done) => <ImageForm row={row} done={done} />}
        />
      )}
    </div>
  );
}

function ImageForm({ row, done }: { row: GalleryImageRow; done: () => void }) {
  const toast = useToast();
  const [alt, setAlt] = useState(row.alt);
  const [caption, setCaption] = useState(row.caption ?? "");
  const [size, setSize] = useState(row.size);
  const [showOnHome, setShowOnHome] = useState(row.showOnHome);
  const [isVisible, setIsVisible] = useState(row.isVisible);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors | undefined>(undefined);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await settled(() =>
      saveGalleryImage({
        id: row.id,
        alt,
        caption: caption.trim() ? caption : null,
        size,
        showOnHome,
        isVisible,
      }),
    );
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(result.fieldErrors);
      return;
    }
    toast("Photograph saved.");
    done();
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-6">
      <FormError message={error} />
      <Field
        id={`img-alt-${row.id}`}
        label="Alt text"
        required
        help="Describe what the photograph shows. Read aloud by screen readers."
        error={firstError(fieldErrors, "alt")}
      >
        {(props) => (
          <Input
            {...props}
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
            maxLength={200}
          />
        )}
      </Field>
      <Field
        id={`img-caption-${row.id}`}
        label="Caption"
        error={firstError(fieldErrors, "caption")}
      >
        {(props) => (
          <Input
            {...props}
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            maxLength={160}
          />
        )}
      </Field>
      <Field
        id={`img-size-${row.id}`}
        label="Size"
        help="How much room it takes in the mosaic. When every photograph is normal, the website arranges them itself."
      >
        {(props) => (
          <Select
            {...props}
            value={size}
            onChange={(event) => setSize(event.target.value as GalleryImageRow["size"])}
          >
            <option value="NORMAL">Normal</option>
            <option value="WIDE">Wide: two across</option>
            <option value="LARGE">Large: two across, two down</option>
          </Select>
        )}
      </Field>
      <Checkbox
        id={`img-home-${row.id}`}
        label="Show on the home page"
        checked={showOnHome}
        onChange={(event) => setShowOnHome(event.target.checked)}
      />
      <Checkbox
        id={`img-visible-${row.id}`}
        label="Show this photograph on the website"
        checked={isVisible}
        onChange={(event) => setIsVisible(event.target.checked)}
      />
      <FormButtons pending={pending} submitLabel="Save photograph" />
    </form>
  );
}
