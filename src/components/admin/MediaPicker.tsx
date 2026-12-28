"use client";

import { useEffect, useId, useRef, useState } from "react";

import { getMediaByIdAction } from "@/actions/page-publish";
import { thumbnailOf } from "@/components/admin/media/MediaGrid";
import { acceptFor, uploadMediaFile } from "@/components/admin/media/uploadMediaFile";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";
import type { MediaRow } from "@/server/repositories/media";

/**
 * Upload one file and use it here — Phase 7b, upload-only since D-154.
 *
 * There is deliberately no library search: an editor sets an image by sending
 * one, and a file that was already stored is recognised by its checksum and
 * reused rather than stored twice (`StoredMedia.reused`). The field holds a
 * media id; `getMediaByIdAction` looks its name and thumbnail up once so the
 * current file is shown instead of an id.
 *
 * `canUpload` is the caller's own `media:upload` check, made on the server —
 * this component never decides permission itself.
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
  folder,
  allowSvg = false,
}: {
  id: string;
  label: string;
  help?: string;
  value: string | null;
  onChange: (id: string | null) => void;
  canEdit?: boolean;
  canUpload?: boolean;
  /** Images go through the resize pipeline; a PDF is stored as it arrives. */
  uploadKind?: "image" | "pdf";
  folder?: string;
  /** The caller has checked `media:upload_svg`; without it an SVG is refused. */
  allowSvg?: boolean;
}) {
  const [chosen, setChosen] = useState<MediaRow | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const labelId = useId();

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

  async function handleFile(file: File | undefined): Promise<void> {
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    const result = await uploadMediaFile(file, { kind: uploadKind, folder, allowSvg });
    setUploading(false);
    if (!result.ok) {
      setUploadError(result.error);
      return;
    }
    onChange(result.data.id);
  }

  const thumb = chosen && chosen.id === value ? thumbnailOf(chosen) : null;
  const canSend = canEdit && canUpload;

  return (
    <div className="flex flex-col gap-2">
      <p id={labelId} className="text-sm font-medium text-ink">
        {label}
      </p>
      {help ? <p className="text-sm text-ink-3">{help}</p> : null}

      {value ? (
        <div className="flex items-center gap-3 rounded-sm border border-rule bg-paper p-2">
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element -- a stored variant, not a path the loader resolves
            <img
              src={thumb}
              alt=""
              className="size-14 shrink-0 rounded-xs bg-paper-2 object-contain"
            />
          ) : (
            <span className="flex size-14 shrink-0 items-center justify-center rounded-xs bg-paper-2 text-ink-3">
              <Icon name="upload" size="md" decorative />
            </span>
          )}
          <p className="min-w-0 flex-1 truncate text-sm text-ink">
            {chosen && chosen.id === value ? chosen.originalName : "Current file"}
          </p>
          {canEdit ? (
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setChosen(null);
              }}
              aria-label={`Remove ${label}`}
              className="shrink-0 rounded-xs p-2 text-ink-3 transition-colors duration-(--dur-fast) hover:bg-paper-2 hover:text-danger"
            >
              <Icon name="trash" size="sm" decorative />
            </button>
          ) : null}
        </div>
      ) : null}

      {canSend ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void handleFile(event.dataTransfer.files[0]);
          }}
          className={cx(
            "flex flex-wrap items-center gap-3 rounded-sm border border-dashed px-3 py-3",
            "transition-colors duration-(--dur-fast)",
            dragging ? "border-brand bg-brand/5" : "border-ink/25",
          )}
        >
          <Icon name="upload" size="md" decorative className="shrink-0 text-ink-3" />
          <p className="min-w-0 flex-1 basis-48 text-sm text-ink-2">
            {uploading
              ? "Uploading…"
              : uploadKind === "pdf"
                ? `Drop a PDF here, or choose one${value ? " to replace it" : ""}.`
                : `Drop an image here, or choose one${value ? " to replace it" : ""}. It is resized in this browser before it is sent.`}
          </p>
          <input
            ref={inputRef}
            id={id}
            type="file"
            aria-labelledby={labelId}
            accept={acceptFor({ kind: uploadKind, allowSvg })}
            disabled={uploading}
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="max-w-48 cursor-pointer text-sm text-ink-2 file:mr-2 file:rounded-xs file:border-0 file:bg-paper-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-ink disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>
      ) : canEdit && !value ? (
        <p className="text-sm text-ink-3">Nothing set. Your account cannot upload files.</p>
      ) : null}

      {uploadError ? (
        <p role="alert" className="text-sm text-danger">
          {uploadError}
        </p>
      ) : null}
    </div>
  );
}
