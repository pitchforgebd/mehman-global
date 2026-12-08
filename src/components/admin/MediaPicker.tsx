"use client";

import { useEffect, useId, useRef, useState } from "react";

import { getMediaByIdAction } from "@/actions/page-publish";
import { searchMediaForLink } from "@/actions/link-search";
import { uploadDocumentMedia, uploadImageMedia } from "@/actions/media";
import { Field, Input } from "@/components/ui/Field";
import { Icon } from "@/icons/Icon";
import { buildImageVariants } from "@/lib/image-pipeline";
import { cx } from "@/lib/cx";
import type { MediaRow } from "@/server/repositories/media";

/** Fallback only for a caller that does not pass `maxSourceBytes` — mirrors
    `SOURCE_MAX_BYTES` in `@/server/services/media`, not imported directly
    because that module is server-only and this component ships to the
    browser (same split `MediaUploader.tsx` makes). */
const DEFAULT_MAX_SOURCE_BYTES = 8 * 1024 * 1024;

/**
 * Search the media library and pick one file — Phase 7b.
 *
 * The third copy of this exact shape (`LinkValuePicker`'s private
 * `ReferenceField`, `SeoTab`'s private `OgImagePicker` were the first two),
 * which is the signal to build it once rather than write a fourth copy for a
 * post's cover image. `getMediaByIdAction` is Phase 7a's, kept where it is
 * rather than moved, since relocating a working, committed action for a
 * cosmetic reason is a risk this extraction does not need to take.
 */
export function MediaPicker({
  id,
  label,
  help,
  value,
  onChange,
  canEdit = true,
  canUpload = false,
  uploadKind = "image",
  maxSourceBytes = DEFAULT_MAX_SOURCE_BYTES,
  folder,
}: {
  id: string;
  label: string;
  help?: string;
  value: string | null;
  onChange: (id: string | null) => void;
  canEdit?: boolean;
  /** Shows an inline dropzone so a new file can be stored without leaving
      this form — docs/06 section 3 asks that an editor never has to detour
      through the media library just to set one field. Off by default: a
      caller opts in only once it has checked `media:upload` itself, the same
      way `media/page.server.tsx` gates `MediaUploader`. */
  canUpload?: boolean;
  /** What this field accepts. Images go through the resize pipeline; a PDF is
      stored as it arrives. */
  uploadKind?: "image" | "pdf";
  /** docs/11 section 7's cap. Passed in because the limit lives in a server
      module; see `DEFAULT_MAX_SOURCE_BYTES` above. */
  maxSourceBytes?: number;
  folder?: string;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<MediaRow[]>([]);
  const [chosen, setChosen] = useState<MediaRow | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const uploadInputId = useId();
  const uploadInputRef = useRef<HTMLInputElement>(null);

  // The field starts with only an id; this looks up its name once so the
  // input shows something better than "Chosen (id: …)" from the first paint.
  // `value` only ever becomes null through the "Clear" button below, which
  // sets `chosen` to null itself in the same click — so there is nothing for
  // this effect to do when it is already empty.
  useEffect(() => {
    if (!value) return;
    let active = true;
    void getMediaByIdAction({ id: value }).then((result) => {
      if (active && result.ok && result.data) setChosen(result.data);
    });
    return () => {
      active = false;
    };
  }, [value]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void searchMediaForLink({ q: q.trim() || undefined }).then((result) => {
        if (result.ok && result.data) setResults(result.data);
      });
    }, 250);
    return () => clearTimeout(handle);
  }, [q]);

  // One file, not a queue: this field holds a single id, so uploading a
  // second file before the first finishes would only race itself. The
  // uploaded row's name is picked up by the `value` effect above once
  // `onChange` sets it — no need to duplicate `MediaRow` from here.
  async function handleUpload(file: File): Promise<void> {
    setUploadError(null);

    if (uploadKind === "pdf") {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        setUploadError("Only PDF files can be stored here.");
        return;
      }
      setUploading(true);
      const result = await uploadDocumentMedia({
        originalName: file.name,
        body: file,
        ...(folder ? { folder } : {}),
      });
      setUploading(false);
      if (!result.ok) {
        setUploadError(result.error);
        return;
      }
      onChange(result.data.id);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setUploadError("Only JPEG, PNG and WebP images can be stored here.");
      return;
    }
    if (file.size > maxSourceBytes) {
      setUploadError(
        `That file is too large. The limit before resizing is ${Math.round(maxSourceBytes / (1024 * 1024))} MB.`,
      );
      return;
    }

    setUploading(true);
    try {
      const built = await buildImageVariants(file);
      const result = await uploadImageMedia({
        originalName: file.name,
        sourceBytes: file.size,
        width: built.width,
        height: built.height,
        blurDataUrl: built.blurDataUrl,
        variants: built.variants.map((variant) => ({
          width: variant.width,
          height: variant.height,
          body: new Blob([variant.bytes as BlobPart], { type: built.format }),
        })),
        ...(folder ? { folder } : {}),
      });
      if (!result.ok) {
        setUploadError(result.error);
        return;
      }
      onChange(result.data.id);
    } catch {
      setUploadError("This browser could not process that image.");
    } finally {
      setUploading(false);
    }
  }

  function handleFiles(files: readonly File[]): void {
    const file = files[0];
    if (file) void handleUpload(file);
  }

  return (
    <div className="relative flex flex-col gap-2">
      <Field id={id} label={label} {...(help ? { help } : {})}>
        {(props) => (
          <Input
            {...props}
            value={open ? q : (chosen?.originalName ?? q)}
            placeholder="Search media by name…"
            disabled={!canEdit}
            onFocus={() => {
              setOpen(true);
              setQ("");
            }}
            onChange={(event) => setQ(event.target.value)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
        )}
      </Field>

      {value && !open ? (
        <div className="flex items-center gap-3">
          <p className="text-xs text-ink-3">
            {chosen ? chosen.originalName : `Chosen (id: ${value})`} — type to search for a
            different file.
          </p>
          {canEdit ? (
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setChosen(null);
              }}
              className="shrink-0 text-xs text-brand underline underline-offset-2 hover:no-underline"
            >
              Clear
            </button>
          ) : null}
        </div>
      ) : null}

      {open && results.length > 0 ? (
        <ul className="absolute top-full z-10 mt-1 w-full rounded-md border border-rule bg-paper p-1 shadow-(--shadow-paper)">
          {results.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(option.id);
                  setChosen(option);
                  setOpen(false);
                }}
                className={cx(
                  "flex w-full items-center gap-2 rounded-sm px-3 py-2 text-start text-sm text-ink-2",
                  "transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-ink",
                  option.id === value && "bg-paper-2 text-ink",
                )}
              >
                {option.id === value ? <Icon name="check" size="sm" decorative /> : null}
                {option.originalName}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {canEdit && canUpload ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            handleFiles([...event.dataTransfer.files]);
          }}
          className={cx(
            "flex items-center gap-3 rounded-sm border border-dashed px-3 py-2",
            "transition-colors duration-(--dur-fast)",
            dragging ? "border-brand bg-brand/5" : "border-rule",
          )}
        >
          <Icon name="upload" size="sm" decorative className="shrink-0 text-ink-3" />
          <label htmlFor={uploadInputId} className="text-xs text-ink-2">
            {uploading
              ? "Uploading…"
              : uploadKind === "pdf"
                ? "Or drop a PDF here, or choose one, to store it and use it here."
                : "Or drop an image here, or choose one — it is resized in this browser before it is sent."}
          </label>
          <input
            ref={uploadInputRef}
            id={uploadInputId}
            type="file"
            accept={uploadKind === "pdf" ? "application/pdf" : "image/jpeg,image/png,image/webp"}
            disabled={uploading}
            onChange={(event) => {
              handleFiles([...(event.target.files ?? [])]);
              if (uploadInputRef.current) uploadInputRef.current.value = "";
            }}
            className="ml-auto max-w-40 cursor-pointer text-xs text-ink-2 file:mr-2 file:rounded-xs file:border-0 file:bg-paper-2 file:px-2 file:py-1 file:text-xs file:font-medium file:text-ink disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      ) : null}
      {uploadError ? <p className="text-xs text-danger">{uploadError}</p> : null}
    </div>
  );
}
