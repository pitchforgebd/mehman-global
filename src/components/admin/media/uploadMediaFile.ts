import { submitFiles } from "@/lib/submit-files";
import { buildImageVariants } from "@/lib/image-pipeline";
import { fail, type Result } from "@/lib/result";
import type { StoredMedia } from "@/server/services/media";

/** Mirrors `SOURCE_MAX_BYTES` in `@/server/services/media`. That module is
    server-only and this file ships to the browser, so the literal is repeated
    here, as `MediaUploader.tsx` does. */
export const MAX_SOURCE_BYTES = 8 * 1024 * 1024;

export type UploadOptions = {
  kind: "image" | "pdf";
  folder?: string | undefined;
  /** The caller has checked `media:upload_svg`; without it an SVG is refused here. */
  allowSvg?: boolean | undefined;
};

const IMAGE_MESSAGE = "Only JPEG, PNG and WebP images can be stored here.";

export function acceptFor({ kind, allowSvg }: UploadOptions): string {
  if (kind === "pdf") return "application/pdf";
  return allowSvg
    ? "image/jpeg,image/png,image/webp,image/svg+xml"
    : "image/jpeg,image/png,image/webp";
}

function isSvg(file: File): boolean {
  return file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");
}

/**
 * Stores one picked file: resizes a raster image in this browser first
 * (docs/11 section 2) and then calls the matching upload action. Every image
 * field in the admin goes through this, so the limits, the messages and the
 * folder handling are written once.
 */
export async function uploadMediaFile(
  file: File,
  options: UploadOptions,
): Promise<Result<StoredMedia>> {
  const folder = options.folder ? { folder: options.folder } : {};

  if (options.kind === "pdf") {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return fail("Only PDF files can be stored here.");
    }
    return await submitFiles<StoredMedia>(
      "media-document",
      { originalName: file.name, ...folder },
      [{ name: file.name, blob: file }],
    );
  }

  if (isSvg(file)) {
    if (!options.allowSvg) {
      return fail(IMAGE_MESSAGE);
    }
    return await submitFiles<StoredMedia>("media-svg", { originalName: file.name, ...folder }, [
      { name: file.name, blob: file },
    ]);
  }

  if (!file.type.startsWith("image/")) {
    return fail(IMAGE_MESSAGE);
  }
  if (file.size > MAX_SOURCE_BYTES) {
    return fail(
      `That file is too large. The limit before resizing is ${Math.round(MAX_SOURCE_BYTES / (1024 * 1024))} MB.`,
    );
  }

  try {
    const built = await buildImageVariants(file);
    return await submitFiles<StoredMedia>(
      "media-image",
      {
        originalName: file.name,
        sourceBytes: file.size,
        width: built.width,
        height: built.height,
        blurDataUrl: built.blurDataUrl,
        variants: built.variants.map(({ width, height }) => ({ width, height })),
        ...folder,
      },
      built.variants.map((variant) => ({
        name: `${variant.width}`,
        blob: new Blob([variant.bytes as BlobPart], { type: built.format }),
      })),
    );
  } catch {
    return fail("This browser could not process that image.");
  }
}

/** `Annual-report_2026.final.PNG` -> `Annual report 2026 final`. */
export function nameFromFile(fileName: string): string {
  return fileName
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/[-_.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
