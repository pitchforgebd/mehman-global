"use client";

import { useId, useRef, useState } from "react";

import { acceptFor, nameFromFile, uploadMediaFile } from "@/components/admin/media/uploadMediaFile";
import { Icon } from "@/icons/Icon";
import { cx } from "@/lib/cx";

/**
 * Drop several images, get back one stored media id per file.
 *
 * Files are sent **one at a time**, as `MediaUploader` does and for the same
 * reason: each is resized in this browser first, and four full-size bitmaps in
 * memory at once is how a phone tab is killed. A failure on one file is listed
 * by name and does not stop the rest, and the files that did store are handed
 * to `onUploaded` even then, so nothing already sent is lost.
 *
 * The caller decides what an uploaded file *becomes* (a gallery image, a
 * client, a page scan); this only moves bytes and names the result.
 */
export type UploadedImage = {
  readonly mediaId: string;
  /** The file's name tidied into a label, for alt text or a client name. */
  readonly label: string;
  /** The stored public path, for showing the file straight away. */
  readonly src: string;
};

export function BulkImageUpload({
  folder,
  max,
  allowSvg = false,
  disabled = false,
  title,
  onUploaded,
}: {
  folder: string;
  /** The most files accepted in one go. */
  max: number;
  allowSvg?: boolean;
  disabled?: boolean;
  title: string;
  onUploaded: (items: UploadedImage[]) => void | Promise<void>;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  async function handleFiles(list: FileList | null): Promise<void> {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;

    const failures: string[] = [];
    const accepted = files.slice(0, max);
    if (files.length > max) failures.push(`Only the first ${max} files were used.`);

    const stored: UploadedImage[] = [];
    for (const [index, file] of accepted.entries()) {
      setBusy(`Uploading ${index + 1} of ${accepted.length}: ${file.name}`);
      const result = await uploadMediaFile(file, { kind: "image", folder, allowSvg });
      if (result.ok) {
        stored.push({
          mediaId: result.data.id,
          label: nameFromFile(file.name),
          src: result.data.src,
        });
      } else failures.push(`${file.name}: ${result.error}`);
    }

    setBusy(null);
    setProblems(failures);
    if (stored.length > 0) await onUploaded(stored);
  }

  const working = busy !== null;

  return (
    <div className="flex flex-col gap-2">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled && !working) void handleFiles(event.dataTransfer.files);
        }}
        className={cx(
          "flex flex-wrap items-center gap-3 rounded-md border border-dashed px-4 py-5",
          "transition-colors duration-(--dur-fast)",
          dragging ? "border-brand bg-brand/5" : "border-ink/25 bg-paper",
        )}
      >
        <Icon name="upload" size="lg" decorative className="shrink-0 text-ink-3" />
        <div className="min-w-0 flex-1">
          <label htmlFor={inputId} className="text-sm font-medium text-ink">
            {title}
          </label>
          <p className="text-sm text-ink-3" aria-live="polite">
            {busy ??
              `Drop up to ${max} images, or choose them. Each is resized in this browser before it is sent.`}
          </p>
        </div>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={acceptFor({ kind: "image", allowSvg })}
          disabled={disabled || working}
          onChange={(event) => {
            void handleFiles(event.target.files);
            if (inputRef.current) inputRef.current.value = "";
          }}
          className="max-w-56 cursor-pointer text-sm text-ink-2 file:mr-2 file:rounded-xs file:border-0 file:bg-paper-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-ink disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      {problems.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-1 text-sm text-danger">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
