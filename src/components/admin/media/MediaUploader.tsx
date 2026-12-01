"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/icons/Icon";
import { buildImageVariants } from "@/lib/image-pipeline";
import { cx } from "@/lib/cx";
import { uploadDocumentMedia, uploadImageMedia, uploadSvgMedia } from "@/actions/media";

/**
 * The dropzone — docs/06 section 3, docs/11 section 2.
 *
 * This is the one genuinely client-side piece of the media library: the
 * resizing happens here, in this browser, because the host may not have a
 * native image library (CLAUDE.md non-negotiable 3). Everything else on the
 * screen is a server component with no JavaScript, so a progress list that
 * said nothing while a phone spent eleven seconds encoding four variants of a
 * site photograph would be the whole experience of uploading.
 *
 * Files are processed **one at a time**, deliberately. The obvious version
 * runs `Promise.all` over the selection, and on a mid-range Android that holds
 * four full-size bitmaps in memory at once and the tab is killed; serially it
 * is slower and it finishes.
 *
 * `router.refresh()` once at the end rather than after each file: the grid is
 * server-rendered, so a refresh per file would re-query the list five times
 * and make the queue's own progress jump around under the reader's eyes.
 */
type Stage = "waiting" | "resizing" | "uploading" | "done" | "reused" | "failed";

type QueueItem = {
  readonly key: string;
  readonly name: string;
  readonly stage: Stage;
  readonly message?: string;
};

const STAGE_TEXT: Record<Stage, string> = {
  waiting: "Waiting",
  resizing: "Resizing",
  uploading: "Uploading",
  done: "Stored",
  reused: "Already in the library",
  failed: "Failed",
};

export function MediaUploader({
  canUploadSvg,
  maxSourceBytes,
  folder,
}: {
  canUploadSvg: boolean;
  /** docs/11 section 7. Passed in because the cap lives in a server module. */
  maxSourceBytes: number;
  /** Uploads land in the folder the library is currently filtered to. */
  folder?: string | undefined;
}) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<readonly QueueItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  const accept = canUploadSvg
    ? "image/jpeg,image/png,image/webp,image/svg+xml,application/pdf"
    : "image/jpeg,image/png,image/webp,application/pdf";

  function setStage(key: string, stage: Stage, message?: string): void {
    setQueue((current) =>
      current.map((item) =>
        item.key === key ? { ...item, stage, ...(message ? { message } : {}) } : item,
      ),
    );
  }

  async function run(files: readonly File[]): Promise<void> {
    if (files.length === 0 || busy) return;

    const items: QueueItem[] = files.map((file, index) => ({
      key: `${Date.now().toString(36)}-${index}`,
      name: file.name,
      stage: "waiting",
    }));
    setQueue(items);
    setBusy(true);

    let lastStoredId: string | null = null;

    for (const [index, file] of files.entries()) {
      const item = items[index];
      if (!item) continue;

      try {
        const stored = await upload(file, item.key);
        if (stored) {
          lastStoredId = stored.id;
          setStage(item.key, stored.reused ? "reused" : "done");
        }
      } catch (error) {
        setStage(item.key, "failed", messageFor(error));
      }
    }

    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
    router.refresh();

    // Straight to the alt-text step for the last file stored (docs/11 section
    // 2 step 6). An upload without alt text is flagged in the library and
    // cannot be placed in a section that requires one, so the moment to ask is
    // now, while the editor still knows what the picture shows.
    if (lastStoredId) router.push(`?id=${encodeURIComponent(lastStoredId)}`, { scroll: false });
  }

  async function upload(file: File, key: string): Promise<{ id: string; reused: boolean } | null> {
    const kind = kindOf(file);

    if (kind === "svg" && !canUploadSvg) {
      setStage(key, "failed", "You do not have permission to upload SVG files.");
      return null;
    }
    if (kind === null) {
      setStage(key, "failed", "Only JPEG, PNG, WebP, SVG and PDF files can be stored.");
      return null;
    }

    if (kind === "image" && file.size > maxSourceBytes) {
      setStage(
        key,
        "failed",
        `That file is ${megabytes(file.size)}. The limit before resizing is ${megabytes(maxSourceBytes)}.`,
      );
      return null;
    }

    const shared = {
      originalName: file.name,
      ...(folder ? { folder } : {}),
    };

    if (kind === "svg" || kind === "pdf") {
      setStage(key, "uploading");
      const action = kind === "svg" ? uploadSvgMedia : uploadDocumentMedia;
      const result = await action({ ...shared, body: file });
      if (!result.ok) {
        setStage(key, "failed", result.error);
        return null;
      }
      return { id: result.data.id, reused: result.data.reused };
    }

    setStage(key, "resizing");
    const built = await buildImageVariants(file);

    setStage(key, "uploading");
    const result = await uploadImageMedia({
      ...shared,
      sourceBytes: file.size,
      width: built.width,
      height: built.height,
      blurDataUrl: built.blurDataUrl,
      variants: built.variants.map((variant) => ({
        width: variant.width,
        height: variant.height,
        // A Blob rather than the Uint8Array: React sends it as a multipart
        // part, which is what docs/11 section 2 step 3 describes and what
        // keeps a 300 KB variant out of the JSON payload.
        body: new Blob([variant.bytes as BlobPart], { type: built.format }),
      })),
    });

    if (!result.ok) {
      setStage(key, "failed", result.error);
      return null;
    }
    return { id: result.data.id, reused: result.data.reused };
  }

  return (
    <section className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void run([...event.dataTransfer.files]);
        }}
        className={cx(
          "flex flex-col items-center gap-3 rounded-md border border-dashed px-6 py-8 text-center",
          "transition-colors duration-(--dur-fast)",
          dragging ? "border-brand bg-brand/5" : "border-rule bg-paper",
        )}
      >
        <Icon name="upload" size="lg" decorative className="text-ink-3" />

        <div className="flex flex-col gap-1">
          {/* A real file input inside a real label, so this works with the
              keyboard and with a screen reader without any of it being
              reimplemented. The drag handlers above are the addition. */}
          <label htmlFor={inputId} className="text-base font-medium text-ink">
            Drop files here, or choose them
          </label>
          <p className="text-sm text-ink-2">
            JPEG, PNG and WebP are resized in this browser to {megabytes(maxSourceBytes)} or less
            before they are sent. PDFs are stored as they are
            {canUploadSvg ? ", and SVGs are checked for scripts" : ""}.
          </p>
        </div>

        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={accept}
          disabled={busy}
          onChange={(event) => void run([...(event.target.files ?? [])])}
          className={cx(
            "cursor-pointer rounded-sm border border-ink/20 bg-paper px-3 py-2 text-sm text-ink-2",
            "file:mr-3 file:rounded-xs file:border-0 file:bg-paper-2 file:px-3 file:py-1.5",
            "file:text-sm file:font-medium file:text-ink",
            "disabled:cursor-not-allowed disabled:opacity-60",
          )}
        />
      </div>

      {queue.length > 0 ? (
        <div className="rounded-md border border-rule bg-paper">
          <ul aria-live="polite" className="flex flex-col">
            {queue.map((item) => (
              <li
                key={item.key}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-rule px-3 py-2 text-sm last:border-b-0"
              >
                <span className="min-w-0 truncate font-medium text-ink">{item.name}</span>
                <span
                  className={cx(
                    "tabular-nums",
                    item.stage === "failed" ? "text-danger" : "text-ink-2",
                  )}
                >
                  {STAGE_TEXT[item.stage]}
                </span>
                {item.message ? <p className="w-full text-sm text-danger">{item.message}</p> : null}
              </li>
            ))}
          </ul>

          {!busy ? (
            <div className="flex justify-end border-t border-rule px-3 py-2">
              <Button variant="ghost" size="sm" onClick={() => setQueue([])}>
                Clear this list
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function kindOf(file: File): "image" | "svg" | "pdf" | null {
  const name = file.name.toLowerCase();
  if (file.type === "image/svg+xml" || name.endsWith(".svg")) return "svg";
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (file.type.startsWith("image/")) return "image";
  return null;
}

function megabytes(bytes: number): string {
  const value = bytes / (1024 * 1024);
  return `${Number.isInteger(value) ? value : value.toFixed(1)} MB`;
}

function messageFor(error: unknown): string {
  // The pipeline's own errors are written to be read by an editor; anything
  // else is a browser fault and says so rather than showing a stack.
  if (error instanceof Error && error.message) return error.message;
  return "This browser could not process that file.";
}
